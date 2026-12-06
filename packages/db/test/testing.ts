/** Helpers for tests that run against the local Supabase stack (access-rule and admin smoke tests). */
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/database.types';
import { localEnv } from './local-env';
import { totp } from './totp';

export { localEnv, type LocalEnv } from './local-env';
export { totp } from './totp';

export interface TestUser {
  id: string;
  email: string;
  password: string;
}

function serviceClient() {
  const env = localEnv();
  return createClient<Database>(env.url, env.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** A confirmed user with a random email and password; `admin` adds it to admins. */
export async function createTestUser({ admin }: { admin: boolean }): Promise<TestUser> {
  const service = serviceClient();
  const email = `e2e-${randomUUID()}@example.test`;
  const password = `Local-Test-${randomUUID()}-A1`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  if (admin) {
    const { error: adminError } = await service.from('admins').insert({ user_id: data.user.id });
    if (adminError) throw adminError;
  }
  return { id: data.user.id, email, password };
}

/** Deletes test users and the articles a test created (by slug prefix). */
export async function cleanUp(users: TestUser[], slugPrefix?: string): Promise<void> {
  const service = serviceClient();
  if (slugPrefix) {
    // Images the test uploaded as covers or gallery images go too: rows and files.
    const [articles, projects] = await Promise.all([
      service.from('articles').select('cover_path').like('slug', `${slugPrefix}%`),
      service.from('projects').select('cover_path, gallery_paths').like('slug', `${slugPrefix}%`),
    ]);
    const paths = [
      ...(articles.data ?? []).map((a) => a.cover_path),
      ...(projects.data ?? []).flatMap((p) => [p.cover_path, ...p.gallery_paths]),
    ].filter((path): path is string => Boolean(path));
    await service.from('articles').delete().like('slug', `${slugPrefix}%`);
    await service.from('projects').delete().like('slug', `${slugPrefix}%`);
    if (paths.length > 0) {
      await service.from('media').delete().in('path', paths);
      await service.storage.from('media').remove(paths);
    }
  }
  for (const user of users) await service.auth.admin.deleteUser(user.id);
}

/**
 * Signs in as the user, passes two-factor login (aal2) with the user's authenticator secret,
 * and tries to insert an article. Returns the database error, or null if the insert was allowed.
 */
export async function tryInsertArticleAs(user: TestUser, secret: string): Promise<string | null> {
  const env = localEnv();
  const client = createClient<Database>(env.url, env.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInError } = await client.auth.signInWithPassword({ email: user.email, password: user.password });
  if (signInError) throw signInError;
  const { data: factors, error: listError } = await client.auth.mfa.listFactors();
  if (listError) throw listError;
  const factor = factors.totp[0];
  if (!factor) throw new Error('The user has no verified authenticator.');
  // The code in the current 30 s window may already have been used by the browser; the next one is accepted too.
  let verifyError = (await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(secret) })).error;
  if (verifyError) {
    verifyError = (
      await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(secret, Date.now() + 30_000) })
    ).error;
  }
  if (verifyError) throw verifyError;
  const { error } = await client.from('articles').insert({ slug: `e2e-denied-${user.id}`, topic: 'ai' });
  return error ? error.message : null;
}

/** A copy of the site-wide content rows, so a test can put them back. */
export interface SiteSnapshot {
  settings: Database['public']['Tables']['site_settings']['Row'][];
  translations: Database['public']['Tables']['site_settings_translations']['Row'][];
  experience: Database['public']['Tables']['experience']['Row'][];
  experienceTranslations: Database['public']['Tables']['experience_translations']['Row'][];
  mediaPaths: string[];
}

/** Reads settings, settings translations, experience and the media index (service role). */
export async function snapshotSite(): Promise<SiteSnapshot> {
  const service = serviceClient();
  const read = async <T>(query: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> => {
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data ?? [];
  };
  const [settings, translations, experience, experienceTranslations, media] = await Promise.all([
    read(service.from('site_settings').select('*')),
    read(service.from('site_settings_translations').select('*')),
    read(service.from('experience').select('*')),
    read(service.from('experience_translations').select('*')),
    read(service.from('media').select('path')),
  ]);
  return { settings, translations, experience, experienceTranslations, mediaPaths: media.map((row) => row.path) };
}

/** Puts the rows from `snapshotSite` back: removes added experience and media, restores edited rows. */
export async function restoreSite(snapshot: SiteSnapshot): Promise<void> {
  const service = serviceClient();
  const check = (error: { message: string } | null) => {
    if (error) throw new Error(error.message);
  };
  for (const row of snapshot.settings) {
    check((await service.from('site_settings').update(row).eq('id', row.id)).error);
  }
  check((await service.from('site_settings_translations').upsert(snapshot.translations)).error);
  const keep = snapshot.experience.map((row) => row.id);
  const { data: current, error } = await service.from('experience').select('id');
  check(error);
  const added = (current ?? []).map((row) => row.id).filter((id) => !keep.includes(id));
  if (added.length > 0) check((await service.from('experience').delete().in('id', added)).error);
  check((await service.from('experience').upsert(snapshot.experience)).error);
  check((await service.from('experience_translations').upsert(snapshot.experienceTranslations)).error);
  const { data: media, error: mediaError } = await service.from('media').select('path');
  check(mediaError);
  const addedMedia = (media ?? []).map((row) => row.path).filter((path) => !snapshot.mediaPaths.includes(path));
  if (addedMedia.length > 0) {
    check((await service.from('media').delete().in('path', addedMedia)).error);
    await service.storage.from('media').remove(addedMedia);
  }
}

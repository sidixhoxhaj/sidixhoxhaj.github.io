import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '../src/database.types';
import { localEnv } from './local-env';
import { totp } from './totp';

type Client = ReturnType<typeof createClient<Database>>;

const env = localEnv();
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient<Database>(env.url, env.serviceRoleKey, options);
const anon = createClient<Database>(env.url, env.anonKey, options);

const DRAFT_ARTICLE_ID = 'a271c1e0-0000-4000-8000-000000000003';
const DRAFT_PROJECT_ID = '9a0e0000-0000-4000-8000-000000000003';
// Created by the tests themselves, so they do not depend on what the seed publishes.
const PUBLISHED_ARTICLE_SLUG = `rls-published-${randomUUID()}`;

const createdUsers: string[] = [];
const password = `Local-Test-${randomUUID()}-A1`;

async function signedInUser({ admin }: { admin: boolean }): Promise<Client> {
  const email = `rls-${randomUUID()}@example.test`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  createdUsers.push(data.user.id);
  if (admin) {
    const { error: adminError } = await service.from('admins').insert({ user_id: data.user.id });
    if (adminError) throw adminError;
  }
  const client = createClient<Database>(env.url, env.anonKey, options);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return client;
}

/** Enrolls an authenticator app and verifies a code, raising the session to aal2. */
async function passTwoFactor(client: Client): Promise<void> {
  const { data: factor, error } = await client.auth.mfa.enroll({ factorType: 'totp' });
  if (error) throw error;
  const { error: verifyError } = await client.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code: totp(factor.totp.secret),
  });
  if (verifyError) throw verifyError;
}

function newArticle() {
  return { slug: `rls-${randomUUID()}`, topic: 'ai' as const };
}

beforeAll(async () => {
  const { error } = await service.from('articles').insert({
    slug: PUBLISHED_ARTICLE_SLUG,
    topic: 'ai',
    status: 'published',
    published_at: new Date().toISOString(),
    last_published_at: new Date().toISOString(),
  });
  if (error) throw error;
});

afterAll(async () => {
  await service.from('articles').delete().like('slug', 'rls-%');
  await service.from('redirects').delete().like('from_path', '/writing/rls-%');
  await service.from('redirects').delete().like('to_path', '/writing/rls-%');
  for (const id of createdUsers) await service.auth.admin.deleteUser(id);
});

describe('anonymous visitor', () => {
  it('reads published articles but never drafts', async () => {
    const { data, error } = await anon.from('articles').select('id, status');
    expect(error).toBeNull();
    expect(data?.length).toBeGreaterThan(0);
    expect(data?.every((row) => row.status === 'published')).toBe(true);
    expect(data?.some((row) => row.id === DRAFT_ARTICLE_ID)).toBe(false);
  });

  it('cannot read translations of a draft article', async () => {
    const { data } = await anon.from('article_translations').select('title').eq('article_id', DRAFT_ARTICLE_ID);
    expect(data).toEqual([]);
  });

  it('cannot read draft projects or their translations', async () => {
    const { data: projects } = await anon.from('projects').select('id').eq('id', DRAFT_PROJECT_ID);
    const { data: translations } = await anon
      .from('project_translations')
      .select('name')
      .eq('project_id', DRAFT_PROJECT_ID);
    expect(projects).toEqual([]);
    expect(translations).toEqual([]);
  });

  it('reads the settings, experience and skill overrides', async () => {
    for (const table of [
      'site_settings',
      'site_settings_translations',
      'experience',
      'experience_translations',
      'skill_overrides',
    ] as const) {
      const { data, error } = await anon.from(table).select('*');
      expect(error, table).toBeNull();
      expect(data?.length, table).toBeGreaterThan(0);
    }
  });

  it('cannot read admins or deploys', async () => {
    const admins = await anon.from('admins').select('*');
    const deploys = await anon.from('deploys').select('*');
    expect(admins.data ?? []).toEqual([]);
    expect(deploys.data ?? []).toEqual([]);
  });

  it('cannot insert into any content table', async () => {
    const attempts = await Promise.all([
      anon.from('articles').insert(newArticle()),
      anon.from('article_translations').insert({ article_id: DRAFT_ARTICLE_ID, locale: 'de' }),
      anon.from('projects').insert({ slug: `rls-${randomUUID()}`, kind: 'saas' }),
      anon.from('experience').insert({ company: 'RLS', start_date: '2020-01-01' }),
      anon.from('skill_overrides').insert({ slug: `rls-${randomUUID()}` }),
      anon.from('site_settings_translations').upsert({ locale: 'de', intro_md: 'x' }),
      anon.from('media').insert({ path: `2026/12/${randomUUID()}.png` }),
      anon.from('redirects').insert({ from_path: '/writing/rls-a/', to_path: '/writing/rls-b/' }),
      anon.from('deploys').insert({}),
      anon.from('admins').insert({ user_id: randomUUID() }),
    ]);
    for (const { error } of attempts) expect(error).not.toBeNull();
  });

  it('cannot update or delete anything', async () => {
    const { data: before } = await service.from('articles').select('id');
    const update = await anon.from('articles').update({ featured: false }).neq('slug', '').select('id');
    const remove = await anon.from('articles').delete().neq('slug', '').select('id');
    const settings = await anon.from('site_settings').update({ allow_ai_crawlers: false }).eq('id', true).select('id');
    expect(update.data ?? []).toEqual([]);
    expect(remove.data ?? []).toEqual([]);
    expect(settings.data ?? []).toEqual([]);

    const { data: stillThere } = await service.from('articles').select('id');
    expect(before?.length).toBeGreaterThan(0);
    expect(stillThere?.length).toBe(before?.length);
  });

  it('has no write rights at all, not only rows hidden by row level security', async () => {
    // "permission denied for table" comes from the grants, before any row level security policy.
    // A filter that matches no row, so a regression could never delete real data.
    const nowhere = '00000000-0000-4000-8000-000000000000';
    const attempts = await Promise.all([
      anon.from('articles').delete().eq('id', nowhere),
      anon.from('article_translations').delete().eq('article_id', nowhere),
      anon.from('projects').delete().eq('id', nowhere),
      anon.from('project_translations').delete().eq('project_id', nowhere),
      anon.from('experience').delete().eq('id', nowhere),
      anon.from('experience_translations').delete().eq('experience_id', nowhere),
      anon.from('skill_overrides').delete().eq('slug', nowhere),
      anon.from('site_settings').delete().eq('id', false),
      anon.from('site_settings_translations').delete().eq('locale', 'en').eq('intro_md', nowhere),
      anon.from('media').delete().eq('id', nowhere),
      anon.from('redirects').delete().eq('from_path', nowhere),
    ]);
    for (const { error } of attempts) expect(error?.message).toMatch(/permission denied for table/);
  });

  it('cannot run the publish functions', async () => {
    const article = await anon.rpc('publish_article', { article_id: DRAFT_ARTICLE_ID });
    const project = await anon.rpc('publish_project', { project_id: DRAFT_PROJECT_ID });
    expect(article.error?.message).toMatch(/permission denied/);
    expect(project.error?.message).toMatch(/permission denied/);
  });

  it('cannot upload to the media bucket', async () => {
    const { error } = await anon.storage
      .from('media')
      .upload(`2026/12/${randomUUID()}.png`, new Blob(['x'], { type: 'image/png' }));
    expect(error).not.toBeNull();
  });
});

describe('signed-in user who is not an admin', () => {
  let user: Client;
  beforeAll(async () => {
    user = await signedInUser({ admin: false });
  });

  it('cannot read drafts or write', async () => {
    const { data } = await user.from('articles').select('id').eq('id', DRAFT_ARTICLE_ID);
    expect(data).toEqual([]);
    const { error } = await user.from('articles').insert(newArticle());
    expect(error).not.toBeNull();
  });

  it('cannot start or read deploys', async () => {
    const { error } = await user.from('deploys').insert({ reason: 'rebuild' });
    expect(error).not.toBeNull();
    const { data } = await user.from('deploys').select('id');
    expect(data ?? []).toEqual([]);
  });
});

describe('admin', () => {
  let admin: Client;
  beforeAll(async () => {
    admin = await signedInUser({ admin: true });
  });

  it('cannot write before passing two-factor authentication', async () => {
    const { error } = await admin.from('articles').insert(newArticle());
    expect(error).not.toBeNull();
    const { data } = await admin.from('articles').select('id').eq('id', DRAFT_ARTICLE_ID);
    expect(data).toEqual([]);
  });

  describe('after two-factor authentication', () => {
    beforeAll(async () => {
      await passTwoFactor(admin);
    });

    it('reads drafts and writes articles', async () => {
      const { data: draft } = await admin.from('articles').select('id').eq('id', DRAFT_ARTICLE_ID);
      expect(draft).toHaveLength(1);

      const { data, error } = await admin.from('articles').insert(newArticle()).select('id').single();
      expect(error).toBeNull();
      const { error: deleteError } = await admin
        .from('articles')
        .delete()
        .eq('id', data?.id ?? '');
      expect(deleteError).toBeNull();
    });

    it('records a deploy with a reason, and refuses an unknown reason', async () => {
      const { data, error } = await admin.from('deploys').insert({ reason: 'skills' }).select('id, reason').single();
      expect(error).toBeNull();
      expect(data?.reason).toBe('skills');
      const bad = await admin.from('deploys').insert({ reason: 'nonsense' });
      expect(bad.error).not.toBeNull();
      await service
        .from('deploys')
        .delete()
        .eq('id', data?.id ?? '');
    });

    it('cannot add admins', async () => {
      const { error } = await admin.from('admins').insert({ user_id: randomUUID() });
      expect(error).not.toBeNull();
    });

    it('uploads to and deletes from the media bucket', async () => {
      const path = `2026/12/${randomUUID()}.png`;
      const upload = await admin.storage.from('media').upload(path, new Blob(['x'], { type: 'image/png' }));
      expect(upload.error).toBeNull();
      const remove = await admin.storage.from('media').remove([path]);
      expect(remove.error).toBeNull();
    });

    it('records a redirect when a published slug changes', async () => {
      const { data: original } = await service
        .from('articles')
        .select('id')
        .eq('slug', PUBLISHED_ARTICLE_SLUG)
        .single();
      const renamed = `rls-${randomUUID()}`;

      const { error } = await admin
        .from('articles')
        .update({ slug: renamed })
        .eq('id', original?.id ?? '');
      expect(error).toBeNull();

      const { data: redirect } = await anon
        .from('redirects')
        .select('to_path')
        .eq('from_path', `/writing/${PUBLISHED_ARTICLE_SLUG}/`)
        .single();
      expect(redirect?.to_path).toBe(`/writing/${renamed}/`);

      // Renaming back makes the original path live again and removes its redirect.
      await admin
        .from('articles')
        .update({ slug: PUBLISHED_ARTICLE_SLUG })
        .eq('id', original?.id ?? '');
      const { data: gone } = await anon
        .from('redirects')
        .select('id')
        .eq('from_path', `/writing/${PUBLISHED_ARTICLE_SLUG}/`);
      expect(gone).toEqual([]);
    });
  });
});

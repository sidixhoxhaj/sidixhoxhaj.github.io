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
  if (slugPrefix) await service.from('articles').delete().like('slug', `${slugPrefix}%`);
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

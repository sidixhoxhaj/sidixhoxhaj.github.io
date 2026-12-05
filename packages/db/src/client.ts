import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type DbClient = SupabaseClient<Database>;

export interface DbClientOptions {
  url: string;
  /** Always the anon (publishable) key. The service role key never leaves Supabase. */
  anonKey: string;
  /** Keep the session between page loads (admin). Off for the site build. */
  persistSession?: boolean;
}

export function createDbClient({ url, anonKey, persistSession = false }: DbClientOptions): DbClient {
  return createClient<Database>(url, anonKey, {
    auth: { persistSession, autoRefreshToken: persistSession },
  });
}

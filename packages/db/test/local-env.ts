import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export interface LocalEnv {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));

/**
 * Keys of the local Supabase stack. These are the well-known local
 * development keys, never production ones. Env vars win when set (CI).
 */
export function localEnv(): LocalEnv {
  const fromEnv = {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  if (fromEnv.url && fromEnv.anonKey && fromEnv.serviceRoleKey) {
    return { url: fromEnv.url, anonKey: fromEnv.anonKey, serviceRoleKey: fromEnv.serviceRoleKey };
  }

  let output: string;
  try {
    output = execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'json'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    throw new Error('Local Supabase is not running. Start it with `pnpm db:start`.');
  }

  const status = JSON.parse(output.slice(output.indexOf('{'))) as Record<string, string | undefined>;
  const url = status.API_URL;
  const anonKey = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
  const serviceRoleKey = status.SERVICE_ROLE_KEY ?? status.SECRET_KEY;
  if (!url || !anonKey || !serviceRoleKey) {
    throw new Error('Could not read the local Supabase URL and keys from `supabase status`.');
  }
  return { url, anonKey, serviceRoleKey };
}

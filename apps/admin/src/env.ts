/** Admin configuration from Vite env. Only the anon key: every write is checked by RLS and two-factor login. */
function required(name: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
  const value = import.meta.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy apps/admin/.env.example to apps/admin/.env and fill it in.`);
  return value;
}

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]']);

/**
 * The local stack listens on every network interface. When the admin is opened from another
 * device (http://192.168.x.x:5173), 127.0.0.1 would point at that device, so use the address
 * the page was loaded from. Production URLs are never loopback, so they pass unchanged.
 */
function reachable(value: string): string {
  const url = new URL(value);
  if (LOOPBACK.has(url.hostname) && !LOOPBACK.has(window.location.hostname)) {
    url.hostname = window.location.hostname;
  }
  return url.origin;
}

export const env = {
  supabaseUrl: reachable(required('VITE_SUPABASE_URL')),
  supabaseAnonKey: required('VITE_SUPABASE_ANON_KEY'),
  /** The public site, for "View site" and "View on site" links. */
  siteUrl: import.meta.env.VITE_SITE_URL ?? 'https://sidixhoxhaj.github.io',
};

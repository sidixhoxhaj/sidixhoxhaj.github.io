/** Admin configuration from Vite env. Only the anon key: every write is checked by RLS and two-factor login. */
function required(name: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
  const value = import.meta.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy apps/admin/.env.example to apps/admin/.env and fill it in.`);
  return value;
}

export const env = {
  supabaseUrl: required('VITE_SUPABASE_URL'),
  supabaseAnonKey: required('VITE_SUPABASE_ANON_KEY'),
  /** The public site, for "View site" and "View on site" links. */
  siteUrl: import.meta.env.VITE_SITE_URL ?? 'https://sidixhoxhaj.github.io',
};

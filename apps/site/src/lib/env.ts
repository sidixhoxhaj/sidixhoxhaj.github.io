/** Build-time configuration. Only the anon key is ever used. */

function read(name: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[name] ?? process.env[name];
  return value && value.trim() !== '' ? value.trim() : undefined;
}

function required(name: string): string {
  const value = read(name);
  if (!value) {
    // Build safety: never deploy an empty site because content could not be read.
    throw new Error(`Missing ${name}. Copy apps/site/.env.example to apps/site/.env and fill it in.`);
  }
  return value;
}

export const env = {
  get supabaseUrl() {
    return required('SUPABASE_URL');
  },
  get supabaseAnonKey() {
    return required('SUPABASE_ANON_KEY');
  },
  /** owner/name of the public skills repo. */
  skillsRepo: read('SKILLS_REPO') ?? 'sidixhoxhaj/ai-lab',
  /** Optional: lets local builds read the skills repo while it is still private. */
  githubToken: read('GITHUB_TOKEN'),
  /** Optional: Cloudflare Web Analytics site token. No script without it. */
  cloudflareAnalyticsToken: read('CF_ANALYTICS_TOKEN'),
};

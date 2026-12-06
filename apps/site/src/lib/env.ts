import { execFileSync } from 'node:child_process';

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
  /** Optional: branch of the skills repo to read instead of its default branch. */
  skillsRef: read('SKILLS_REF'),
  /**
   * Lets builds read the skills repo while it is still private: GITHUB_TOKEN, or on your own
   * machine the token of your `gh` login (read when needed, never stored).
   */
  get githubToken() {
    return read('GITHUB_TOKEN') ?? (process.env.CI ? undefined : ghToken());
  },
  /** Optional: Cloudflare Web Analytics site token. No script without it. */
  cloudflareAnalyticsToken: read('CF_ANALYTICS_TOKEN'),
};

let cachedGhToken: string | undefined | null = null;

/** Token of the local GitHub CLI login, if `gh` is installed and signed in. */
function ghToken(): string | undefined {
  if (cachedGhToken === null) {
    try {
      cachedGhToken =
        execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() ||
        undefined;
    } catch {
      cachedGhToken = undefined;
    }
  }
  return cachedGhToken;
}

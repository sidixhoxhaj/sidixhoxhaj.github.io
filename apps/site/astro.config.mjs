// @ts-check
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

// Local builds read apps/site/.env; CI passes the same names as environment variables.
if (existsSync('.env')) process.loadEnvFile('.env');
const env = process.env;
const supabase = env.SUPABASE_URL ? new URL(env.SUPABASE_URL) : undefined;

/** Old slugs get small forwarding pages; keep them out of the sitemap. */
async function redirectPaths() {
  if (!supabase || !env.SUPABASE_ANON_KEY) return [];
  const response = await fetch(new URL('/rest/v1/redirects?select=from_path', supabase), {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` },
  });
  if (!response.ok) throw new Error(`Could not read redirects: ${response.status}`);
  /** @type {{ from_path: string }[]} */
  const rows = await response.json();
  return rows.map((row) => row.from_path);
}
const redirects = await redirectPaths();

/** Our own inline scripts live in src/scripts and are hashed here so the CSP allows exactly them. */
const inlineScriptHashes = readdirSync('src/scripts').map(
  (file) =>
    /** @type {`sha256-${string}`} */ (
      `sha256-${createHash('sha256')
        .update(readFileSync(`src/scripts/${file}`))
        .digest('base64')}`
    ),
);

export default defineConfig({
  site: 'https://sidixhoxhaj.github.io',
  output: 'static',
  trailingSlash: 'always',
  i18n: {
    locales: ['en', 'nl', 'sq'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  // Articles are rendered by src/lib/markdown.ts; Shiki's inline styles would break the CSP.
  markdown: { syntaxHighlight: false },
  image: {
    // Covers and screenshots come from the Supabase media bucket and are optimised at build time.
    remotePatterns: supabase
      ? [
          {
            protocol: supabase.protocol.replace(':', ''),
            hostname: supabase.hostname,
            ...(supabase.port ? { port: supabase.port } : {}),
          },
        ]
      : [],
  },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://cloudflareinsights.com",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ],
      scriptDirective: {
        // Pagefind runs WebAssembly; the Cloudflare beacon is the only third-party script.
        resources: ["'self'", "'wasm-unsafe-eval'", 'https://static.cloudflareinsights.com'],
        hashes: inlineScriptHashes,
      },
    },
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/^\/(en|nl|sq)\//, '/');
        return !/\/404\/?$/.test(page) && !redirects.includes(path);
      },
      i18n: { defaultLocale: 'en', locales: { en: 'en', nl: 'nl', sq: 'sq' } },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});

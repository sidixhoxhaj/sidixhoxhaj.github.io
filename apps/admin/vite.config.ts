import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

interface VercelConfig {
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

/**
 * The security headers Vercel sends (vercel.json), also used by `vite preview` so the smoke
 * tests run the production build under the same Content Security Policy. Locally Supabase runs
 * on http://127.0.0.1:54321, so its origin is allowed and upgrade-insecure-requests is dropped.
 */
function previewHeaders(supabaseUrl: string | undefined): Record<string, string> {
  const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as VercelConfig;
  const headers = Object.fromEntries(vercel.headers.flatMap((rule) => rule.headers.map((h) => [h.key, h.value])));
  const local = supabaseUrl ? new URL(supabaseUrl) : undefined;
  headers['Content-Security-Policy'] = (headers['Content-Security-Policy'] ?? '')
    .split('; ')
    .filter((directive) => directive !== 'upgrade-insecure-requests')
    .map((directive) => {
      if (!local) return directive;
      if (directive.startsWith('connect-src')) return `${directive} ${local.origin} ws://${local.host}`;
      if (directive.startsWith('img-src')) return `${directive} ${local.origin}`;
      return directive;
    })
    .join('; ');
  delete headers['Strict-Transport-Security'];
  return headers;
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd()), ...process.env };
  return {
    plugins: [react(), tailwindcss()],
    // host: true also listens on the local network, so phones and tablets can open the dev server.
    server: { port: 5173, strictPort: true, host: true },
    preview: { headers: previewHeaders(env.VITE_SUPABASE_URL) },
  };
});

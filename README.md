# sidixhoxhaj.github.io

Personal website of Sidi Xhoxhaj and the admin panel that manages it.

- **Site:** Astro, static HTML on GitHub Pages, in English, Dutch, German and Italian.
- **Admin:** Vite + React, hosted on Vercel, behind Supabase Auth with two-factor login.
- **Content:** Supabase (Postgres, Auth, Storage). Publishing in the admin rebuilds the site through GitHub Actions.

## Structure

```
apps/
  site/        Astro public site → GitHub Pages
  admin/       Vite + React admin → Vercel
packages/
  shared/      Zod schemas, locales, topics, UI strings, helpers
  db/          Supabase client and generated database types
  tokens/      Design tokens and Tailwind theme
supabase/
  migrations/  SQL migrations with row level security
  seed.sql     Real settings, experience and photo (no articles)
```

## Requirements

- Node.js 24 (see `.nvmrc`)
- pnpm 12 (`corepack enable`)
- Docker (for the local Supabase stack)

## Getting started

```bash
pnpm install
pnpm db:start     # starts Supabase locally, applies migrations and seed
pnpm dev          # site: http://localhost:4321  admin: http://localhost:5173
```

Copy `apps/site/.env.example` and `apps/admin/.env.example` to `.env` files and fill in the keys printed by `pnpm db:start` when you need the apps to read from Supabase. The site needs Supabase for every build: without it the build fails rather than ship an empty site.

To try it on a phone or tablet on the same Wi-Fi, open the `Network` address that `pnpm dev` prints (e.g. `http://192.168.1.20:5173`). Both dev servers listen on the local network, and the admin then reaches the local Supabase at that same address. macOS may ask once whether Node may accept incoming connections: allow it.

## The admin

Run it locally:

1. Copy `apps/admin/.env.example` to `apps/admin/.env` and set `VITE_SUPABASE_ANON_KEY` to the anon key from `pnpm exec supabase status`.
2. Create a local admin: `pnpm admin:create <email> '<password>'`.
3. Run `pnpm dev` and open http://localhost:5173.

The first login asks you to set up an authenticator app (two-factor); later logins ask for the code.

Create the production admin:

1. In the Supabase dashboard, open Authentication and create the user.
2. In the SQL editor, add the user to the admins table: `insert into public.admins (user_id) values ('<uuid>');`
3. In Authentication settings, enable TOTP multi-factor authentication.
4. On Vercel, set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_SITE_URL`.

### Security

The code is public, so nothing depends on it being secret. What protects the content:

- The database decides. Every table has row level security, and only a user listed in `admins` whose session passed two-factor login (`is_admin()`) can write. Visitors only have read rights on published content (`supabase/migrations/20261207000400_least_privilege.sql`); `pnpm test:db` checks this.
- Only the anon key is ever used by the apps; it is public by design. The service role key stays in Supabase and in local test runs.
- The admin sends a strict Content Security Policy and other security headers (`apps/admin/vercel.json`); the smoke tests run the production build with them.
- Uploads are images only, up to 10 MB; SVGs with scripts, links to other sites or entity tricks are refused.

Production settings to check in the Supabase dashboard (Authentication):

- Sign-ups off. TOTP multi-factor on. Log in and set up the authenticator app right after creating the admin user.
- Passwords: at least 12 characters with lower and upper case letters and digits; turn on "Secure password change" and leaked password protection if your plan has it.
- URL configuration: Site URL and redirect URLs only the admin's Vercel domain.
- Keep the default rate limits for sign-ins and code checks.

Locally, Docker publishes the Supabase ports (including Studio, which has no password) on your network. That only exposes local test data, but stop it (`pnpm db:stop`) on networks you don't trust.

## The public site

Everything is static HTML built from Supabase and the [ai-lab](https://github.com/sidixhoxhaj/ai-lab) repo:

- Pages per language: Home, AI (skill library and one page per skill), Writing, articles, Work, projects, Career, and a 404 in all three languages.
- Missing translations fall back to English with a short note.
- Each article and skill also has a Markdown copy (`.md` next to the page), plus `llms.txt`, `llms-full.txt`, `rss.xml`, `robots.txt`, a sitemap and one Open Graph image per page.
- Changed slugs keep working through small redirect pages generated from the `redirects` table.
- A Content Security Policy is set in a meta tag. Our own inline scripts live in `apps/site/src/scripts` and are hashed into it by `astro.config.mjs`.
- The first-visit loader shows once per browser (`localStorage`), never on later page loads, and never with reduced motion.

Skills are read from the ai-lab repo on GitHub. While it is private, local builds use your `gh` login (or set `GITHUB_TOKEN` to a read-only token); `SKILLS_REF` picks a branch other than the default.

`pnpm db:reset` loads only site settings, experience and the photo, so your local site shows real content. The automated tests use example content instead: `pnpm db:reset:test` adds the example article and project from `supabase/seed-test.sql`, and `SKILLS_FIXTURES=1` builds with the test skill in `apps/site/tests/fixtures/ai-lab`. To run the smoke tests locally: `pnpm db:reset:test`, then `SKILLS_FIXTURES=1 pnpm --filter @sx/site build` and `pnpm --filter @sx/site test:e2e`.

Deploys run through the **Deploy site** workflow (manual for now). It needs the repository secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY` and, while ai-lab is private, `SKILLS_REPO_TOKEN`, plus the optional variable `CF_ANALYTICS_TOKEN`.

## Scripts

| Command                            | What it does                                                 |
| ---------------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                         | Runs the site and the admin                                  |
| `pnpm build`                       | Builds both apps                                             |
| `pnpm lint`                        | ESLint over the whole repo                                   |
| `pnpm typecheck`                   | TypeScript and `astro check`                                 |
| `pnpm test`                        | Unit tests                                                   |
| `pnpm test:db`                     | Access-rule tests against the local database                 |
| `pnpm --filter @sx/site test:e2e`  | Playwright smoke tests over the built site                   |
| `pnpm --filter @sx/admin test:e2e` | Playwright smoke tests for the admin (needs `pnpm db:start`) |
| `pnpm admin:create`                | Creates a local admin: `<email> '<password>'`                |
| `pnpm format`                      | Prettier                                                     |
| `pnpm db:reset`                    | Re-applies migrations and seed                               |
| `pnpm db:types`                    | Regenerates database types (run after every migration)       |

## Database changes

Every change is a new file in `supabase/migrations`, with row level security policies for any new table in the same file. Run `pnpm db:reset` and `pnpm db:types`, then commit the migration together with the regenerated types. CI fails if they drift apart.

## Contact

[LinkedIn](https://www.linkedin.com/in/sidixhoxhaj/) · [GitHub](https://github.com/sidixhoxhaj)

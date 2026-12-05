# AGENTS.md

Short version of the build spec for coding agents. The full spec is the Claude Doc "Personal website — build spec for the AI agent"; the design is the canvas "Sidi Xhoxhaj portfolio redesign". Read both before writing code. When something is not designed or specified, ask Sidi instead of inventing it.

## What this is

Sidi Xhoxhaj's personal site (sidixhoxhaj.github.io) and a private admin panel.

- `apps/site`: Astro + React islands, static output, GitHub Pages. Content is pulled from Supabase at build time.
- `apps/admin`: Vite + React SPA on Vercel. Never indexed.
- `packages/shared`: Zod schemas (the single source of truth for content shapes), locales, topics, UI strings, shared helpers.
- `packages/db`: typed Supabase client and generated database types.
- `packages/tokens`: design tokens and the Tailwind v4 theme (`@sx/tokens/theme.css`).
- `supabase/`: migrations, seed, config, later Edge Functions.

Languages: English (default), Dutch, Albanian, under `/en/`, `/nl/`, `/sq/`. The admin UI stays in English.

## Commands

```bash
pnpm install
pnpm db:start        # local Supabase (needs Docker); applies migrations + seed
pnpm db:reset        # re-apply migrations and seed.sql
pnpm db:types        # regenerate packages/db/src/database.types.ts after a migration
pnpm dev             # site on :4321, admin on :5173
pnpm lint | typecheck | test | build
pnpm test:db         # access-rule (RLS) tests against the local stack
pnpm --filter @sx/site build      # needs apps/site/.env (SKILLS_FIXTURES=1 while ai-lab is private)
pnpm --filter @sx/site test:e2e   # Playwright smoke tests over apps/site/dist
pnpm format
```

## Rules

- Work one phase at a time, on its own branch, with a pull request. Stop and report before the next phase.
- TypeScript strict, no `any`. Content shapes come from `packages/shared` schemas, never redefined in an app.
- Keep dependencies to the decided stack; ask before adding a package.
- Database changes only through migrations in `supabase/migrations`. Every new table gets RLS policies in the same migration, using `public.is_admin()` for writes. Regenerate types after each migration (CI fails on drift).
- `is_admin()` is true only for a user in `admins` whose session passed two-factor authentication (aal2).
- Never commit secrets or `.env` files; update `.env.example` when a variable is added. Apps only ever use the anon key.
- No placeholder or lorem text in shipped UI. Square-bracket placeholders like `[YOUR PHOTO]` must be gone before launch.
- Semantic HTML, labels on every input, visible focus, WCAG AA contrast, 44px touch targets.
- Public site: no email address, no CV, no phone number, no tracking other than Cloudflare Web Analytics.
- Add a Vitest test for shared logic and a Playwright smoke test for every new route or admin flow.
- Commits and pull requests carry no co-author or AI attribution lines.
- Keep this file and the README in step with what you build.

## Site notes

- Content is read once per build in `apps/site/src/lib/content.ts` and validated with the shared schemas; any read error fails the build.
- Skills come from the ai-lab repo (`src/lib/skills.ts`): `skills/`, `agents/` (SKILL.md) and `mcp/` (README.md).
- Inline scripts go in `apps/site/src/scripts/*.js` and are added with `<script is:inline set:html={…} />`; the config hashes them into the CSP. Do not add inline `style` attributes.
- New routes need an entry in `apps/site/tests/smoke.spec.ts`.

## Data notes

- Each content type has a base table plus a `_translations` table keyed by `(id, locale)`.
- "Unpublished changes" = `updated_at > last_published_at`. Editing a translation bumps the parent's `updated_at`.
- Changing the slug of an item that has been published writes a row to `redirects` (paths without locale prefix, e.g. `/writing/old/`); the build writes one redirect page per locale.
- Anonymous users read only published articles and projects (and their translations), plus settings, experience, skill overrides, media and redirects. `admins` and `deploys` are admin-only.
- Media files live in the public `media` bucket at `{yyyy}/{mm}/{uuid}.{ext}`; images only, 10 MB max.

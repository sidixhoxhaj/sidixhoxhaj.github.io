# AGENTS.md

Short version of the build spec for coding agents. The full spec is the Claude Doc "Personal website — build spec for the AI agent"; the design is the canvas "Sidi Xhoxhaj portfolio redesign". Read both before writing code. When something is not designed or specified, ask Sidi instead of inventing it.

## What this is

Sidi Xhoxhaj's personal site (sidixhoxhaj.github.io) and a private admin panel.

- `apps/site`: Astro + React islands, static output, GitHub Pages. Content is pulled from Supabase at build time.
- `apps/admin`: Vite + React SPA on Vercel. Never indexed.
- `packages/shared`: Zod schemas (the single source of truth for content shapes), locales, topics, UI strings, shared helpers.
- `packages/db`: typed Supabase client and generated database types.
- `packages/tokens`: design tokens and the Tailwind v4 theme (`@sx/tokens/theme.css`).
- `supabase/`: migrations, seed, config, Edge Functions (`functions/`: `publish`, `deploy-status`).

Languages: English (default, at the root: `/writing/`), Dutch, German and Italian under `/nl/`, `/de/`, `/it/`. Routes live in `src/pages/[...lang]/`; English has no `lang` param (`langParam`, `localeFromParam` in `src/lib/i18n.ts`). `/en/` forwards to `/`. The admin UI stays in English.

## Commands

```bash
pnpm install
pnpm db:start        # local Supabase (needs Docker); applies migrations + seed
pnpm db:reset        # re-apply migrations and seed.sql (settings, experience, photo: no articles or projects)
pnpm db:reset:test   # same plus supabase/seed-test.sql (example article, project, drafts) for the tests
pnpm db:types        # regenerate packages/db/src/database.types.ts after a migration
pnpm dev             # site on :4321, admin on :5173
pnpm lint | typecheck | test | build
pnpm test:db         # access-rule (RLS) tests against the local stack
pnpm --filter @sx/site build      # needs apps/site/.env; reads ai-lab via your gh login (SKILLS_FIXTURES=1 = test skill)
pnpm --filter @sx/site test:e2e   # Playwright smoke tests over apps/site/dist
pnpm admin:create <email> '<password>'  # create a local admin user
pnpm --filter @sx/admin test:e2e  # admin smoke tests against the local stack (needs pnpm db:start)
pnpm format
```

## Rules

- Work one phase at a time, on its own branch, with a pull request. Stop and report before the next phase.
- TypeScript strict, no `any`. Content shapes come from `packages/shared` schemas, never redefined in an app.
- Keep dependencies to the decided stack; ask before adding a package.
- Database changes only through migrations in `supabase/migrations`. Every new table gets RLS policies in the same migration, using `public.is_admin()` for writes, and explicit grants: tables and functions start with no rights for `anon` and `authenticated` (`20261207000400_least_privilege.sql`), so grant only what the apps use and add a check to `packages/db/test/rls.test.ts`. Regenerate types after each migration (CI fails on drift).
- `is_admin()` is true only for a user in `admins` whose session passed two-factor authentication (aal2).
- The repo is public: security must never depend on the code being secret. Never commit secrets or `.env` files; update `.env.example` when a variable is added. Apps only ever use the anon key.
- No placeholder or lorem text in shipped UI. Square-bracket placeholders like `[YOUR PHOTO]` must be gone before launch.
- Semantic HTML, labels on every input, visible focus, WCAG AA contrast, 44px touch targets.
- Public site: no email address, no CV, no phone number, no tracking other than Cloudflare Web Analytics.
- Add a Vitest test for shared logic and a Playwright smoke test for every new route or admin flow.
- Commits and pull requests carry no co-author or AI attribution lines.
- Keep this file and the README in step with what you build.

## Site notes

- Content is read once per build in `apps/site/src/lib/content.ts` and validated with the shared schemas; any read error fails the build.
- Skills come from the ai-lab repo (`src/lib/skills.ts`): `skills/`, `agents/` (SKILL.md) and `mcp/` (README.md). `SKILLS_REF` reads another branch.
- No sample content in local dev: example content exists only for tests (`supabase/seed-test.sql`, `apps/site/tests/fixtures/ai-lab`). Smoke tests need `pnpm db:reset:test` and a `SKILLS_FIXTURES=1` build.
- Inline scripts go in `apps/site/src/scripts/*.js` and are added with `<script is:inline set:html={…} />`; the config hashes them into the CSP. Do not add inline `style` attributes.
- Components live in `apps/site/src/components/`: `layout/` (Header, Footer, Loader), `ui/` (building blocks with no content knowledge: PageIntro, DisplayTitle, SectionLabel, Card, ButtonLink, BackLink, CodeBlock, CommandLine, SplitRow, TeaserSection, Cover, Portrait, Fallback, FilterLinks, ListToolbar, Pagination), `content/` (one component per content shape: SkillCard, ArticleItem, FeaturedArticle, ArticleCard, ProjectItem, ProjectPager, ExperienceItem, Byline, ShareBar, InstallBox, TechStack, RelatedCard) `listings/` (one page of a paged list: WritingListing, WorkListing, AiListing; the list route and its `page/[page]` route both render it) and `islands/` (React, interactive). Pages only load data and compose these; a repeated pattern becomes a component, not copied markup.
- Links go through `paths` in `src/lib/i18n.ts` (e.g. `paths.article(locale, slug)`); shared text styles are utilities in `src/styles/global.css` (`display`, `heading-section`, `heading-block`, `eyebrow`, `kicker`, `highlight`).
- New routes need an entry in `apps/site/tests/smoke.spec.ts`.
- Lists show 10 items a page (`PAGE_SIZE` in `src/lib/listings.ts`); the pager appears only when there are more. Pages are static: `/writing/`, `/writing/page/2/`. Filters are links to their own paged lists: `/writing/topic/{topic}/`, `/work/kind/{kind}/`, `/ai/type/{type}/`. The search box (`ListSearch` island, matching in `@sx/shared/search`) searches every item of the current list, not just the page shown. Paging helpers (`pageCount`, `pageSlice`, `pagePath`, `pageLinks`) are in `packages/shared/src/pagination.ts`.
- Tech icons live in `apps/site/src/icons/tech/{key}.svg` (single colour, `currentColor`); the keys and display names are `TECHS` in `packages/shared/src/tech.ts`. Adding a tool means adding both.

## Admin notes

- Structure: `src/lib` (supabase client, auth, and one data module per screen: articles, projects, overview, mediaLibrary, skills, settings; `media.ts` uploads), `src/components/ui` (shadcn-style building blocks on the site tokens: Button, Input/Textarea/Select/Label/FieldNote, Badge, DropdownMenu, ConfirmDialog, FormDialog, Panel, PageHeader), `src/components/layout` (AdminLayout sidebar, RequireAdmin gate), `src/components/editor` (RichEditor: Tiptap storing Markdown, with a `skillCard` node for `::skill{slug="…"}`) and `src/routes` (Login, ArticlesList, `editor/`, `overview/`, `projects/`, `skills/`, `media/`, `settings/`). Shared pieces used by several screens: `ArticleStatus`, `GalleryPanel`, `LocaleTabs`, `SaveStatus`, `Switch` in `src/components`.
- Login is email and password, then a TOTP code; the first login enrolls an authenticator app. The UI gate is a convenience; the database (`is_admin()`: an `admins` row plus aal2) is the real check.
- Editor: language tabs (en/nl/de/it) with "Copy from English". It autosaves about 2.5 seconds after a change, on blur and when the tab is hidden. A language with no text is not saved (its row is deleted). Word count and reading time are saved per language.
- Publish calls the `publish_article` RPC (mark only, it never deploys: the editors say the change goes live with Publish changes on the Overview), which sets `status`, `published_at` and `last_published_at` in one statement. The button is disabled while the publish checklist (`publishChecklist` in `packages/shared/src/checklist.ts`) fails. The slug of a published article is locked behind a confirm; changing it makes the database write a redirect.
- Uploads: `uploadImage` checks type and size (`imageUploadError` in `packages/shared/src/media.ts`), refuses SVGs with scripts, stores the file at `{yyyy}/{mm}/{uuid}.{ext}` and adds a `media` row with size and alt text per locale.
- Preview renders the editor HTML with the shared article styles in `@sx/tokens/prose.css`, which the site uses too. The intro loader styles are shared the same way (`@sx/tokens/loader.css`): the site shows the loader on the first visit, the admin login every time (`IntroLoader`).
- Overview: "Waiting to deploy" (`waitingToDeploy` in `packages/shared/src/deploys.ts`, loaded by `loadWaiting` in `lib/deploys.ts`) with the Publish changes and Rebuild site buttons and live progress (`DeployProgress`, `useDeploy`); "Unpublished changes" (`hasUnpublishedChanges`: edited after publishing; never-published drafts are just drafts); counts and deploy history from `deploys`.
- Projects follow the article pattern: `publish_project` RPC, `projectChecklist`, a gallery reordered by drag or by buttons, alt text per image on its `media` row.
- AI Lab (skills, agents and MCP servers, with type tabs) reads the public ai-lab repo through the GitHub API in the browser (`skillRoots`, `readSkillManifest` in `packages/shared/src/skills-repo.ts`); featured, order and category are saved in `skill_overrides`.
- Media: WordPress-style library: an upload area always at the top, grid and list views, filters (used/unused, month), search, bulk select, drag-and-drop upload anywhere on the page, and an attachment details dialog at `/media?item=<id>` (alt text per language, copy URL, delete only when unused: `mediaUsage` in `packages/shared/src/media-usage.ts`). File size and type come from the storage metadata.
- Settings: page texts and the Now list per language, photo, experience, social links (`https` only, no mailto/tel: `packages/shared/src/social.ts`), AI crawlers and search verification. Text autosaves; each experience role has its own Save.
- Admin smoke tests run their own Vite server on 5174 next to `pnpm dev`. Each test creates its own users; the settings test snapshots and restores the settings rows.

## Deploy flow, Edge Functions and workflows

- Editor Publish only marks content. A deploy starts from the Overview (reason `content` or `rebuild`) or the AI Lab page (`skills`) through `startDeploy` in `apps/admin/src/lib/deploys.ts`, which invokes the `publish` Edge Function; `fetchDeployStatus` invokes `deploy-status` (polled every 5 s while a deploy is queued or running). `deploys.reason` is `content`, `skills` or `rebuild`.
- Edge Functions (`supabase/functions`, Deno, strict): both check `is_admin()` with the caller's JWT, answer CORS only for `ADMIN_ORIGINS`, and write to `deploys` as the caller under RLS, never with the service role. `publish` refuses a second deploy (409), inserts the row and calls `POST /repos/{SITE_REPO}/actions/workflows/deploy-site.yml/dispatches` with `deploy_id` and `reason`; `deploy-status` maps the GitHub run with `deployStatusFromRun`, matches a run without id by the deploy id in its title, and fails a deploy with no run after 15 minutes. Secrets: `GH_DEPLOY_TOKEN` (Actions read and write on the site repo only), `SITE_REPO`, `ADMIN_ORIGINS` (`supabase/functions/.env.example`; the real `.env` is ignored). The shared logic file `packages/shared/src/deploys.ts` has no imports so the functions can import it by relative path. The Node ESLint and TypeScript projects skip `supabase/functions`; CI runs `deno check` on them.
- Workflows: `ci.yml` (format, lint, typecheck, unit tests, builds, `deno check`, database tests, site build and both smoke suites), `deploy-site.yml` (`workflow_dispatch` with `deploy_id` and `reason`, pushes to main that touch the site, weekly; `run-name` carries the deploy id; no secrets beyond Supabase; ai-lab is public), `backup.yml` (weekly encrypted dump and media copy, `scripts/backup-media.sh`). See the README for the secrets and variables.

## Data notes

- Each content type has a base table plus a `_translations` table keyed by `(id, locale)`.
- "Unpublished changes" = `updated_at > last_published_at`. Editing a translation bumps the parent's `updated_at`.
- Changing the slug of an item that has been published writes a row to `redirects` (paths without locale prefix, e.g. `/writing/old/`); the build writes one redirect page per locale.
- Anonymous users read only published articles and projects (and their translations), plus settings, experience, skill overrides, media and redirects. `admins` and `deploys` are admin-only.
- Media files live in the public `media` bucket at `{yyyy}/{mm}/{uuid}.{ext}`; images only, 10 MB max.

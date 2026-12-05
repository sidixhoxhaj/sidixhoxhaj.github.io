# sidixhoxhaj.github.io

Personal website of Sidi Xhoxhaj and the admin panel that manages it.

- **Site:** Astro, static HTML on GitHub Pages, in English, Dutch and Albanian.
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
  seed.sql     Demo content for local development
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

Copy `apps/site/.env.example` and `apps/admin/.env.example` to `.env` files and fill in the keys printed by `pnpm db:start` when you need the apps to read from Supabase.

## Scripts

| Command          | What it does                                           |
| ---------------- | ------------------------------------------------------ |
| `pnpm dev`       | Runs the site and the admin                            |
| `pnpm build`     | Builds both apps                                       |
| `pnpm lint`      | ESLint over the whole repo                             |
| `pnpm typecheck` | TypeScript and `astro check`                           |
| `pnpm test`      | Unit tests                                             |
| `pnpm test:db`   | Access-rule tests against the local database           |
| `pnpm format`    | Prettier                                               |
| `pnpm db:reset`  | Re-applies migrations and seed                         |
| `pnpm db:types`  | Regenerates database types (run after every migration) |

## Database changes

Every change is a new file in `supabase/migrations`, with row level security policies for any new table in the same file. Run `pnpm db:reset` and `pnpm db:types`, then commit the migration together with the regenerated types. CI fails if they drift apart.

## Contact

[LinkedIn](https://www.linkedin.com/in/sidixhoxhaj/) · [GitHub](https://github.com/sidixhoxhaj)

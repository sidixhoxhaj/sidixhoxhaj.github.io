-- Deploy history shown on the admin Overview. Admin-only.

create table public.deploys (
  id uuid primary key default gen_random_uuid(),
  triggered_by uuid references auth.users (id) on delete set null,
  github_run_id bigint,
  status public.deploy_status not null default 'queued',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index deploys_created_at_idx on public.deploys (created_at desc);

alter table public.deploys enable row level security;

create policy "Admins manage deploys"
  on public.deploys for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.deploys from anon;
grant select, insert, update, delete on public.deploys to authenticated;

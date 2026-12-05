-- Foundation: shared enums, helper functions and the admins table.

create type public.locale as enum ('en', 'nl', 'sq');
create type public.publish_status as enum ('draft', 'published');
create type public.article_topic as enum ('ai', 'frontend', 'growth', 'ios');
create type public.project_kind as enum ('ios_app', 'saas', 'open_source', 'client');
create type public.deploy_status as enum ('queued', 'running', 'success', 'failed');

-- Keeps updated_at current on every row change.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Who may write. Sidi is the only row. Rows are added with the service role
-- (SQL editor or CLI), never from the admin app.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create policy "Admins can see their own row"
  on public.admins for select
  to authenticated
  using (user_id = (select auth.uid()));

-- True only for a user listed in admins whose session passed two-factor
-- authentication (aal2). Used by every write policy.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2', false)
    and exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on public.admins from anon;
grant select on public.admins to authenticated;

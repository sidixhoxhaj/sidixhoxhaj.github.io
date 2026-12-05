-- Projects for the Work section and their per-language text.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind public.project_kind not null,
  sort_order integer not null default 0,
  stack text[] not null default '{}',
  app_store_url text,
  github_url text,
  live_url text,
  cover_path text,
  gallery_paths text[] not null default '{}',
  status public.publish_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_published_at timestamptz
);

create index projects_status_sort_order_idx on public.projects (status, sort_order);

create table public.project_translations (
  project_id uuid not null references public.projects (id) on delete cascade,
  locale public.locale not null,
  name text not null default '',
  tagline text not null default '',
  idea text not null default '',
  role text not null default '',
  next text not null default '',
  -- [{ "title": "…", "description": "…" }]
  features jsonb not null default '[]' check (jsonb_typeof(features) = 'array'),
  updated_at timestamptz not null default now(),
  primary key (project_id, locale)
);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create trigger project_translations_set_updated_at
  before update on public.project_translations
  for each row execute function public.set_updated_at();

create trigger projects_record_slug_redirect
  before update of slug on public.projects
  for each row execute function public.record_slug_redirect('work');

create function public.touch_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.projects set updated_at = now()
  where id = coalesce(new.project_id, old.project_id);
  return null;
end;
$$;

create trigger project_translations_touch_project
  after insert or update or delete on public.project_translations
  for each row execute function public.touch_project();

alter table public.projects enable row level security;
alter table public.project_translations enable row level security;

create policy "Published projects are public"
  on public.projects for select
  to anon, authenticated
  using (status = 'published');

create policy "Admins manage projects"
  on public.projects for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Translations of published projects are public"
  on public.project_translations for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id and p.status = 'published'
    )
  );

create policy "Admins manage project translations"
  on public.project_translations for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.projects, public.project_translations to anon;
grant select, insert, update, delete on public.projects, public.project_translations to authenticated;

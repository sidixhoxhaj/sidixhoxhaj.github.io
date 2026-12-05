-- Site-wide content: skill overrides, experience and settings.
-- All of these are readable by anyone; only admins write.

-- Optional tweaks on top of skills read from the ai-lab repo.
create table public.skill_overrides (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  featured boolean not null default false,
  sort_order integer not null default 0,
  category text,
  updated_at timestamptz not null default now()
);

create trigger skill_overrides_set_updated_at
  before update on public.skill_overrides
  for each row execute function public.set_updated_at();

-- Roles for the About page.
create table public.experience (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  start_date date not null,
  end_date date,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);

create table public.experience_translations (
  experience_id uuid not null references public.experience (id) on delete cascade,
  locale public.locale not null,
  role text not null default '',
  description text not null default '',
  updated_at timestamptz not null default now(),
  primary key (experience_id, locale)
);

create trigger experience_set_updated_at
  before update on public.experience
  for each row execute function public.set_updated_at();

create trigger experience_translations_set_updated_at
  before update on public.experience_translations
  for each row execute function public.set_updated_at();

-- A single row: the id column can only ever be true.
create table public.site_settings (
  id boolean primary key default true check (id),
  -- { "linkedin": "https://…", "github": "https://…", "x": "https://…" }
  social_links jsonb not null default '{}' check (jsonb_typeof(social_links) = 'object'),
  allow_ai_crawlers boolean not null default true,
  -- { "google": "…", "bing": "…" }
  search_verification jsonb not null default '{}' check (jsonb_typeof(search_verification) = 'object'),
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (true);

create table public.site_settings_translations (
  locale public.locale primary key,
  intro_md text not null default '',
  now_items text[] not null default '{}',
  about_bio_md text not null default '',
  updated_at timestamptz not null default now()
);

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

create trigger site_settings_translations_set_updated_at
  before update on public.site_settings_translations
  for each row execute function public.set_updated_at();

alter table public.skill_overrides enable row level security;
alter table public.experience enable row level security;
alter table public.experience_translations enable row level security;
alter table public.site_settings enable row level security;
alter table public.site_settings_translations enable row level security;

create policy "Skill overrides are public" on public.skill_overrides
  for select to anon, authenticated using (true);
create policy "Admins manage skill overrides" on public.skill_overrides
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Experience is public" on public.experience
  for select to anon, authenticated using (true);
create policy "Admins manage experience" on public.experience
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Experience translations are public" on public.experience_translations
  for select to anon, authenticated using (true);
create policy "Admins manage experience translations" on public.experience_translations
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Site settings are public" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins update site settings" on public.site_settings
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Site settings translations are public" on public.site_settings_translations
  for select to anon, authenticated using (true);
create policy "Admins manage site settings translations" on public.site_settings_translations
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on
  public.skill_overrides,
  public.experience,
  public.experience_translations,
  public.site_settings,
  public.site_settings_translations
to anon;

grant select, insert, update, delete on
  public.skill_overrides,
  public.experience,
  public.experience_translations,
  public.site_settings_translations
to authenticated;

-- The settings row is created above and is never inserted or deleted.
grant select, update on public.site_settings to authenticated;

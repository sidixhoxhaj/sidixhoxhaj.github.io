-- Least privilege for the API roles.
--
-- Supabase grants every new table and function in public to anon and authenticated by default,
-- so the narrower grants in earlier migrations came on top of full rights (insert, update, delete,
-- truncate). Row level security still blocked writes, but TRUNCATE ignores row level security.
-- Start from nothing and grant back exactly what the apps use. Row level security policies keep
-- deciding which rows; these grants decide which operations are possible at all.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- Future tables and functions start without rights; each migration grants what it needs.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from public, anon, authenticated;

-- Visitors (the site build) read published content and site-wide settings.
grant select on
  public.articles,
  public.article_translations,
  public.projects,
  public.project_translations,
  public.redirects,
  public.media,
  public.skill_overrides,
  public.experience,
  public.experience_translations,
  public.site_settings,
  public.site_settings_translations
to anon;

-- Signed-in users: row level security limits every write (and private reads) to is_admin().
grant select, insert, update, delete on
  public.articles,
  public.article_translations,
  public.projects,
  public.project_translations,
  public.redirects,
  public.media,
  public.skill_overrides,
  public.experience,
  public.experience_translations,
  public.site_settings_translations,
  public.deploys
to authenticated;
-- The settings row is created once and never inserted or deleted.
grant select, update on public.site_settings to authenticated;
-- Only to see one's own admin row; rows are added with the service role.
grant select on public.admins to authenticated;

-- Policies call is_admin(), including policies evaluated for visitors.
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.publish_article(uuid, timestamptz) to authenticated;
grant execute on function public.publish_project(uuid) to authenticated;
-- Trigger functions need no grant: PostgreSQL does not check EXECUTE for triggers.

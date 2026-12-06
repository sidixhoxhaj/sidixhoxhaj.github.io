-- Text on the public site that the original data model left out, so every
-- piece of it can be edited from the admin.

alter table public.site_settings
  -- Photo on Home and in article bylines: a path inside the media bucket.
  add column photo_path text;

-- Tools used in each role, shown as icons on Career. Values are keys of TECHS in packages/shared.
alter table public.experience
  add column stack text[] not null default '{}';

alter table public.site_settings_translations
  -- Intro lines under the page titles.
  add column ai_intro text not null default '',
  add column writing_intro text not null default '',
  add column work_intro text not null default '',
  add column career_intro text not null default '';

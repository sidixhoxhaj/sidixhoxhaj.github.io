-- Text on the public site that the original data model left out, so every
-- piece of it can be edited from the admin.

alter table public.site_settings
  -- Stack list on the About page; tool names are the same in every language.
  add column stack text[] not null default '{}',
  -- Photo on Home and About: a path inside the media bucket.
  add column photo_path text;

alter table public.site_settings_translations
  -- "What I do" cards on About: [{ "title": "…", "description": "…" }]
  add column what_i_do jsonb not null default '[]' check (jsonb_typeof(what_i_do) = 'array'),
  -- Intro lines under the page titles.
  add column ai_intro text not null default '',
  add column writing_intro text not null default '',
  add column work_intro text not null default '';

-- Why a deploy was started from the admin: new content, an ai-lab change, or a manual rebuild.
-- The `publish` Edge Function writes it; the admin Overview shows it in the deploy history.
-- Table rights and the admin-only policy from 20261205000700_deploys.sql cover the new column.

alter table public.deploys
  add column reason text not null default 'content'
  check (reason in ('content', 'skills', 'rebuild'));

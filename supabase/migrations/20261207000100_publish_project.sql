-- Publishing a project from the admin.
--
-- One statement sets status and last_published_at, so last_published_at and the updated_at
-- that the trigger sets are the same now(): a fresh publish has no "unpublished changes".
-- Security invoker: the caller's RLS applies, so only an admin (aal2) can publish.
create function public.publish_project(project_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.projects
  set status = 'published',
      last_published_at = now()
  where id = project_id;
$$;

revoke all on function public.publish_project(uuid) from public;
grant execute on function public.publish_project(uuid) to authenticated;

-- Publishing an article from the admin.
--
-- One statement sets status, the publish date and last_published_at, so last_published_at and
-- the updated_at that the trigger sets are the same now(): a fresh publish has no "unpublished
-- changes". Security invoker: the caller's RLS applies, so only an admin (aal2) can publish.
create function public.publish_article(article_id uuid, publish_date timestamptz default null)
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.articles
  set status = 'published',
      published_at = coalesce(publish_date, published_at, now()),
      last_published_at = now()
  where id = article_id;
$$;

revoke all on function public.publish_article(uuid, timestamptz) from public;
grant execute on function public.publish_article(uuid, timestamptz) to authenticated;

-- Articles and their per-language text.
-- "Unpublished changes" = updated_at > last_published_at.

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  topic public.article_topic not null,
  status public.publish_status not null default 'draft',
  featured boolean not null default false,
  cover_path text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_published_at timestamptz
);

create index articles_status_published_at_idx on public.articles (status, published_at desc);

create table public.article_translations (
  article_id uuid not null references public.articles (id) on delete cascade,
  locale public.locale not null,
  title text not null default '',
  summary text not null default '',
  body_md text not null default '',
  meta_description text not null default '',
  word_count integer not null default 0 check (word_count >= 0),
  reading_minutes integer not null default 0 check (reading_minutes >= 0),
  updated_at timestamptz not null default now(),
  primary key (article_id, locale)
);

create trigger articles_set_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

create trigger article_translations_set_updated_at
  before update on public.article_translations
  for each row execute function public.set_updated_at();

create trigger articles_record_slug_redirect
  before update of slug on public.articles
  for each row execute function public.record_slug_redirect('writing');

-- Editing a translation counts as a change to the article.
create function public.touch_article()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.articles set updated_at = now()
  where id = coalesce(new.article_id, old.article_id);
  return null;
end;
$$;

create trigger article_translations_touch_article
  after insert or update or delete on public.article_translations
  for each row execute function public.touch_article();

alter table public.articles enable row level security;
alter table public.article_translations enable row level security;

create policy "Published articles are public"
  on public.articles for select
  to anon, authenticated
  using (status = 'published');

create policy "Admins manage articles"
  on public.articles for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Translations of published articles are public"
  on public.article_translations for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.articles a
      where a.id = article_id and a.status = 'published'
    )
  );

create policy "Admins manage article translations"
  on public.article_translations for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.articles, public.article_translations to anon;
grant select, insert, update, delete on public.articles, public.article_translations to authenticated;

-- Media: the public storage bucket and an index of its files.

-- Files are stored as {yyyy}/{mm}/{uuid}.{ext} inside the media bucket.
-- Images only, up to 10 MB. SVGs are checked for scripts by the admin before upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
);

-- Public read comes from the bucket being public; only admins can list or change files.
create policy "Admins list media files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create policy "Admins upload media files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'media'
    and (select public.is_admin())
    and name ~ '^[0-9]{4}/[0-9]{2}/[0-9a-f-]{36}\.(jpe?g|png|webp|avif|svg)$'
  );

create policy "Admins update media files"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));

create policy "Admins delete media files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));

create table public.media (
  id uuid primary key default gen_random_uuid(),
  -- Path inside the media bucket, e.g. 2026/12/0b6c…-….webp
  path text not null unique,
  width integer check (width > 0),
  height integer check (height > 0),
  -- { "en": "…", "nl": "…", "sq": "…" }
  alt jsonb not null default '{}' check (jsonb_typeof(alt) = 'object'),
  created_at timestamptz not null default now()
);

alter table public.media enable row level security;

-- The site build needs alt text and dimensions for every image it renders.
create policy "Media index is public"
  on public.media for select
  to anon, authenticated
  using (true);

create policy "Admins manage the media index"
  on public.media for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.media to anon;
grant select, insert, update, delete on public.media to authenticated;

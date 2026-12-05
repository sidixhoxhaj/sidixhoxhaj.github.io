-- Redirects for changed slugs. GitHub Pages has no server redirects, so the
-- site build writes a small redirect page at every from_path.
--
-- Paths are stored without the locale prefix (for example /writing/old-slug/);
-- the build writes one redirect page per locale (/en/…, /nl/…, /sq/…).

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  from_path text not null unique check (from_path ~ '^/[a-z0-9/-]+/$'),
  to_path text not null check (to_path ~ '^/[a-z0-9/-]+/$'),
  created_at timestamptz not null default now(),
  check (from_path <> to_path)
);

alter table public.redirects enable row level security;

create policy "Redirects are public"
  on public.redirects for select
  to anon, authenticated
  using (true);

create policy "Admins manage redirects"
  on public.redirects for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select on public.redirects to anon;
grant select, insert, update, delete on public.redirects to authenticated;

-- Trigger for articles and projects: when the slug of an item that has been
-- published before changes, point the old path (and any older paths that led
-- to it) at the new one. TG_ARGV[0] is the section prefix, e.g. 'writing'.
create function public.record_slug_redirect()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_path text := '/' || tg_argv[0] || '/' || old.slug || '/';
  new_path text := '/' || tg_argv[0] || '/' || new.slug || '/';
begin
  if new.slug is distinct from old.slug and old.last_published_at is not null then
    -- The new path is live again, so it must not redirect anywhere.
    delete from public.redirects where from_path = new_path;
    -- Collapse chains: anything that led to the old path now leads to the new one.
    update public.redirects set to_path = new_path where to_path = old_path;
    insert into public.redirects (from_path, to_path)
    values (old_path, new_path)
    on conflict (from_path) do update set to_path = excluded.to_path;
  end if;
  return new;
end;
$$;

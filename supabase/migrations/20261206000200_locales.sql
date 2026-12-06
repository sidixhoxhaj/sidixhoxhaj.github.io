-- Languages change: Albanian goes, German and Italian come in. English and Dutch stay.
-- Postgres cannot remove a value from an enum, so the type is rebuilt.
-- Any Albanian rows are deleted first; Albanian alt text is removed from media.

delete from public.article_translations where locale = 'sq';
delete from public.project_translations where locale = 'sq';
delete from public.experience_translations where locale = 'sq';
delete from public.site_settings_translations where locale = 'sq';
update public.media set alt = alt - 'sq' where alt ? 'sq';

alter type public.locale rename to locale_old;
create type public.locale as enum ('en', 'nl', 'de', 'it');

alter table public.article_translations alter column locale type public.locale using locale::text::public.locale;
alter table public.project_translations alter column locale type public.locale using locale::text::public.locale;
alter table public.experience_translations alter column locale type public.locale using locale::text::public.locale;
alter table public.site_settings_translations alter column locale type public.locale using locale::text::public.locale;

drop type public.locale_old;

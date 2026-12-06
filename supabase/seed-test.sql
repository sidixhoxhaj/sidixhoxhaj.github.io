-- Test content: one example article and project that fill every part of their pages, plus a
-- draft of each that the public must never see. Loaded only for automated tests (CI, smoke
-- and access-rule tests) with `pnpm db:seed:test`, never by a plain `pnpm db:reset`.
-- The examples are English-only on purpose, so the "not translated yet" fallback can be tested.

-- Projects --------------------------------------------------------------------

-- One example project that fills every part of the project page, plus a draft.
insert into public.projects (id, slug, kind, sort_order, stack, github_url, live_url, status, last_published_at) values
('9a0e0000-0000-4000-8000-000000000001', 'example-project', 'open_source', 1, array['Astro', 'TypeScript', 'Supabase'],
  'https://github.com/sidixhoxhaj', 'https://sidixhoxhaj.github.io', 'published', now()),
('9a0e0000-0000-4000-8000-000000000003', 'seed-draft-project', 'open_source', 3, array['TypeScript'], null, null, 'draft', null);

insert into public.project_translations (project_id, locale, name, tagline, idea, role, next, features) values
('9a0e0000-0000-4000-8000-000000000001', 'en', 'Example project',
  'A sample project that shows how a *project page* looks. Replace it with real work in the admin.',
  E'Each project page tells a short story: the problem, what you built and what comes next. This sample fills every section so the layout can be checked before real projects go in.',
  E'Design and build, end to end: interface, data model and deploy.',
  E'Swap this sample for a real project in the admin, then publish.',
  '[
    {"title": "Every section filled", "description": "Idea, role, next steps and key features, so the full layout shows."},
    {"title": "Links", "description": "A GitHub and a live link render as buttons at the top of the page."},
    {"title": "Stack", "description": "Tools are listed on the Work page under the tagline."},
    {"title": "Translations", "description": "Only English is written, so the other languages show the English text with a note."}
  ]'),
('9a0e0000-0000-4000-8000-000000000003', 'en', 'Seed draft project', 'A draft that the public must never see.',
  '', '', '', '[]');

-- Articles --------------------------------------------------------------------
-- One example article that uses every Markdown element the article page styles, plus a draft.

insert into public.articles (id, slug, topic, status, featured, published_at, last_published_at) values
('a271c1e0-0000-4000-8000-000000000001', 'example-article', 'ai', 'published', true, now() - interval '1 day', now()),
('a271c1e0-0000-4000-8000-000000000003', 'seed-draft-article', 'growth', 'draft', false, null, null);

insert into public.article_translations (article_id, locale, title, summary, body_md, meta_description, word_count, reading_minutes) values
('a271c1e0-0000-4000-8000-000000000001', 'en', 'Example article: how writing looks on this site',
  'A sample article that shows headings, lists, quotes, code and an embedded skill.',
  E'This is a sample article. It shows how writing looks on the site, from headings and lists to code and embedded skills. Replace it with a real article in the admin.\n\n## Why a sample\n\nA real layout only shows its problems with real-looking content. Short paragraphs, a list, a quote and a code block are enough to check the type scale, spacing and contrast in both themes.\n\n- Headings break the article into sections.\n- Lists keep steps short and easy to scan.\n- Links like [the AI library](/ai/) use the accent underline.\n\n> Write the takeaway first, then show how you got there.\n\n## Code and skills\n\nCode blocks use the monospace font on a dark background:\n\n```bash\nnpx skills add sidixhoxhaj/ai-lab --skill example-skill\n```\n\nA skill from the library can be embedded as a card:\n\n::skill{slug="example-skill"}\n\n### What to try next\n\n1. Open the Dutch, German or Italian version to see the English fallback note.\n2. Switch to the dark theme.\n3. Copy the link with the share buttons below.',
  'A sample article that shows how headings, lists, quotes, code and embedded skills look on the site.', 190, 1),
('a271c1e0-0000-4000-8000-000000000003', 'en', 'Seed draft article',
  'A draft that the public must never see.', E'Draft body.', '', 2, 1);

-- Published seed items start with no unpublished changes: in one statement,
-- now() is the same for last_published_at and the updated_at trigger.
update public.articles set last_published_at = now() where status = 'published';
update public.projects set last_published_at = now() where status = 'published';

-- Demo content for local development only. Never runs against production.
-- Some translations are left out on purpose, so the English fallback can be tested.

-- Settings -------------------------------------------------------------------

update public.site_settings set social_links = '{
  "linkedin": "https://www.linkedin.com/in/sidixhoxhaj/",
  "github": "https://github.com/sidixhoxhaj",
  "x": "https://x.com/sidi_io"
}', stack = array['Vue.js', 'React', 'Next.js', 'TypeScript', 'Tailwind', 'SCSS', 'Supabase', 'Playwright', 'Figma', 'SwiftUI'];

insert into public.site_settings_translations (locale, intro_md, now_items, about_bio_md) values
(
  'en',
  'I''m a frontend engineer in Haarlem. I run growth experiments at Nmbrs, build iOS apps on the side, and lately spend most evenings on *AI skills and agents*. This is where I share them, and what I learn.',
  array[
    'Building **Jolvo**, the fitness tracker that doesn''t track you.',
    'Growing an open repo of AI skills & agents.',
    'Growth engineering at Nmbrs.'
  ],
  'Seed bio for local development. Sidi writes the real one in the admin.'
),
(
  'nl',
  'Ik ben frontend engineer in Haarlem. Ik doe groei-experimenten bij Nmbrs, bouw iOS-apps naast mijn werk en besteed de meeste avonden aan AI-skills en agents. Hier deel ik ze, en wat ik leer.',
  array[
    'Ik bouw **Jolvo**, de fitnesstracker die jou niet volgt.',
    'Een open repo met AI-skills en agents laten groeien.',
    'Growth engineering bij Nmbrs.'
  ],
  'Seed-bio voor lokale ontwikkeling.'
);

update public.site_settings_translations set
  ai_intro = 'An open library of the skills and agents I build and use in my own work: design, frontend and iOS. Install the whole set, or just the one you need.',
  writing_intro = 'Notes on frontend, growth experiments, iOS and building with AI. Mostly things I learned the hard way.',
  work_intro = 'Products and side projects I design and build end to end.',
  what_i_do = '[
    {"title": "Frontend & design systems", "description": "Vue, React and TypeScript interfaces, and component libraries that teams actually adopt."},
    {"title": "Growth & experiments", "description": "A/B tests, analytics and conversion work on products with hundreds of thousands to millions of users."},
    {"title": "AI & iOS", "description": "Skills and agents that speed up design and frontend work, and native SwiftUI apps of my own."}
  ]',
  about_bio_md = E'I''m Sidi Xhoxhaj, a senior frontend engineer from Albania, living in Haarlem in the Netherlands.\n\nI''ve been building for the web since 2016: from WordPress sites for clients in Albania and Switzerland, to design systems and experimentation programs for platforms used by millions. Today I''m a growth engineer at Nmbrs, where I run A/B tests, build design system components and create AI tools for the team.\n\nOutside work I build my own products, like [Jolvo](/en/work/jolvo/), and an open library of [AI skills and agents](/en/ai/). I write about what I learn on the way.'
where locale = 'en';

-- Experience (from the previous site) ---------------------------------------

insert into public.experience (id, company, start_date, end_date, sort_order) values
('5e3d0000-0000-4000-8000-000000000001', 'Nmbrs', '2026-02-01', null, 1),
('5e3d0000-0000-4000-8000-000000000002', 'BookerZzz', '2021-11-01', '2026-01-31', 2),
('5e3d0000-0000-4000-8000-000000000003', 'Ritech International', '2021-03-01', '2021-11-01', 3),
('5e3d0000-0000-4000-8000-000000000004', 'Optima Italia', '2018-10-01', '2021-03-01', 4),
('5e3d0000-0000-4000-8000-000000000005', 'MEDIAWeb Group', '2016-10-01', '2018-10-01', 5);

insert into public.experience_translations (experience_id, locale, role, description) values
('5e3d0000-0000-4000-8000-000000000001', 'en', 'Frontend Growth Engineer',
  'B2B payroll platform serving 800K+ users. A/B experiments, design system components, analytics tracking and custom AI solutions for a multidisciplinary growth team.'),
('5e3d0000-0000-4000-8000-000000000002', 'en', 'Senior Frontend Developer',
  'Multi-country booking platform serving 5M+ monthly users across 8 European markets. Led a design system across 4 platforms, frontend architecture for major projects (20% margin increase) and A/B testing that improved conversions by 13%.'),
('5e3d0000-0000-4000-8000-000000000003', 'en', 'Frontend Developer',
  'E-commerce for US clients, including a $4M+ education platform and fashion e-commerce with 1M+ users. Shopify Plus, custom React applications and automated workflows with Zapier, Klaviyo and third-party APIs.'),
('5e3d0000-0000-4000-8000-000000000004', 'en', 'Frontend Developer',
  'Web platforms for a major telecom and energy company with 600K+ monthly users. Built a design system with 40+ components and design tokens that became the company-wide standard for React development.'),
('5e3d0000-0000-4000-8000-000000000005', 'en', 'Frontend Developer',
  'Custom websites for clients across Albania and Switzerland: 50+ sites with WordPress, PrestaShop and Shopify, including a year-long Chamber of Commerce project. Promoted to team lead of 4 developers.');

-- Projects --------------------------------------------------------------------

insert into public.projects (id, slug, kind, sort_order, stack, status, last_published_at) values
('9a0e0000-0000-4000-8000-000000000001', 'jolvo', 'ios_app', 1, array['SwiftUI', 'HealthKit'], 'published', now()),
('9a0e0000-0000-4000-8000-000000000002', 'boosq', 'saas', 2, array['React', 'TypeScript', 'Supabase'], 'published', now()),
('9a0e0000-0000-4000-8000-000000000003', 'seed-draft-project', 'open_source', 3, array['TypeScript'], 'draft', null);

insert into public.project_translations (project_id, locale, name, tagline, idea, role, next, features) values
('9a0e0000-0000-4000-8000-000000000001', 'en', 'Jolvo', 'The fitness tracker that doesn''t track you.',
  'Seed text: the idea behind Jolvo.', 'Seed text: design and build.', 'Seed text: what comes next.',
  '[{"title": "Private by default", "description": "Seed feature description."}]'),
('9a0e0000-0000-4000-8000-000000000002', 'en', 'Boosq', 'A transparent, candidate-first applicant tracking system.',
  'Seed text: the idea behind Boosq.', 'Seed text: design and build.', 'Seed text: what comes next.', '[]'),
('9a0e0000-0000-4000-8000-000000000003', 'en', 'Seed draft project', 'A draft that the public must never see.',
  '', '', '', '[]');

-- Articles --------------------------------------------------------------------

insert into public.articles (id, slug, topic, status, featured, published_at, last_published_at) values
('a271c1e0-0000-4000-8000-000000000001', 'seed-published-article', 'ai', 'published', true, now() - interval '2 days', now()),
('a271c1e0-0000-4000-8000-000000000002', 'seed-english-only-article', 'frontend', 'published', false, now() - interval '1 day', now()),
('a271c1e0-0000-4000-8000-000000000003', 'seed-draft-article', 'growth', 'draft', false, null, null);

insert into public.article_translations (article_id, locale, title, summary, body_md, meta_description, word_count, reading_minutes) values
('a271c1e0-0000-4000-8000-000000000001', 'en', 'Seed article in two languages',
  'A published seed article with English and Dutch text.',
  E'## Problem\n\nSeed body for local development.\n\n::skill{slug="ios-hig-design"}\n\n## Result\n\nIt renders.',
  'A published seed article with English and Dutch text.', 16, 1),
('a271c1e0-0000-4000-8000-000000000001', 'nl', 'Seed-artikel in twee talen',
  'Een gepubliceerd seed-artikel met Engelse en Nederlandse tekst.',
  E'## Probleem\n\nSeed-tekst voor lokale ontwikkeling.',
  'Een gepubliceerd seed-artikel met Engelse en Nederlandse tekst.', 7, 1),
('a271c1e0-0000-4000-8000-000000000002', 'en', 'Seed article in English only',
  'Dutch and Albanian pages fall back to this English text.',
  E'Seed body for local development.', 'Dutch and Albanian pages fall back to this English text.', 5, 1),
('a271c1e0-0000-4000-8000-000000000003', 'en', 'Seed draft article',
  'A draft that the public must never see.', E'Draft body.', '', 2, 1);

-- Skill overrides ------------------------------------------------------------------

insert into public.skill_overrides (slug, featured, sort_order, category) values
('ios-hig-design', true, 1, 'Design');

-- Published seed items start with no unpublished changes: in one statement,
-- now() is the same for last_published_at and the updated_at trigger.
update public.articles set last_published_at = now() where status = 'published';
update public.projects set last_published_at = now() where status = 'published';

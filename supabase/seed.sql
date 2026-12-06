-- Demo content for local development only. Never runs against production.
-- Articles and projects are written in the admin; test content lives in seed-test.sql.

-- Settings -------------------------------------------------------------------

update public.site_settings set social_links = '{
  "linkedin": "https://www.linkedin.com/in/sidixhoxhaj/",
  "github": "https://github.com/sidixhoxhaj",
  "x": "https://x.com/sidi_io"
}';

-- Every language has its own site text.
insert into public.site_settings_translations
  (locale, intro_md, now_items, ai_intro, writing_intro, work_intro, career_intro, about_bio_md) values
(
  'en',
  E'Senior developer specializing in **Vue.js**, **React.js**, and **design systems** — with a track record of shipping work that drives measurable results.\n\nI like building things people can actually use: my own **mobile apps** and an open-source **AI** Lab repo of **skills**, **agents** and **MCP servers**. This site collects them.',
  array[
    'Building **Jolvo**, the fitness tracker that doesn''t track you.',
    'Growing my AI Lab of open skills and agents.',
    'Growth engineering at Nmbrs Payroll.'
  ],
  'An open library of the **skills** and **agents** I build and use in my own work: design, frontend and iOS. Install the whole set, or just the one you need.',
  'Lessons from building for the **web**, **mobile** and **AI**, from frontend craft to growth experiments. Written down so you don''t have to learn them the hard way.',
  'Things I''ve designed and shipped myself, from first sketch to release: **mobile apps**, **web products** and **open-source tools**.',
  '**Ten years** of building for the web, from client websites to **design systems** and **growth experiments** for products used by millions.',
  E'I''m Sidi Xhoxhaj, a senior frontend engineer based in the Netherlands.\n\nI''ve been building for the web since 2016: from WordPress sites for clients in Albania and Switzerland, to design systems and experimentation programs for platforms used by millions. Today I''m a growth engineer at Nmbrs Payroll, where I run A/B tests, build design system components and create AI tools for the team.\n\nOutside work I build my own products, like Jolvo, and an open library of [AI skills and agents](/en/ai/). I write about what I learn on the way.'
),
(
  'nl',
  E'Senior developer gespecialiseerd in **Vue.js**, **React.js** en **design systems**, met een track record van werk dat meetbare resultaten oplevert.\n\nIk bouw graag dingen die mensen echt kunnen gebruiken: mijn eigen **mobiele apps** en een open-source **AI** Lab-repo met **skills**, **agents** en **MCP-servers**. Op deze site staan ze bij elkaar.',
  array[
    'Ik bouw **Jolvo**, de fitnesstracker die jou niet volgt.',
    'Mijn AI Lab met open skills en agents laten groeien.',
    'Growth engineering bij Nmbrs Payroll.'
  ],
  'Een open bibliotheek met de **skills** en **agents** die ik bouw en zelf gebruik: design, frontend en iOS. Installeer de hele set, of alleen wat je nodig hebt.',
  'Lessen uit het bouwen voor **web**, **mobiel** en **AI**, van frontend-vakmanschap tot groei-experimenten. Opgeschreven zodat jij ze niet op de harde manier hoeft te leren.',
  'Dingen die ik zelf heb ontworpen en uitgebracht, van eerste schets tot release: **mobiele apps**, **webproducten** en **open-source tools**.',
  '**Tien jaar** bouwen voor het web, van websites voor klanten tot **design systems** en **groei-experimenten** voor producten die miljoenen mensen gebruiken.',
  'Seed-bio voor lokale ontwikkeling.'
),
(
  'de',
  E'Senior Developer mit Schwerpunkt auf **Vue.js**, **React.js** und **Design-Systemen**, mit nachweislicher Erfahrung darin, Arbeit zu liefern, die messbare Ergebnisse bringt.\n\nIch baue gern Dinge, die Menschen wirklich nutzen können: eigene **Mobile Apps** und ein Open-Source-Repo, mein **AI** Lab, mit **Skills**, **Agents** und **MCP-Servern**. Auf dieser Seite findest du alles davon.',
  array[
    'Ich baue **Jolvo**, den Fitness-Tracker, der dich nicht trackt.',
    'Mein AI Lab mit offenen Skills und Agents wächst weiter.',
    'Growth Engineering bei Nmbrs Payroll.'
  ],
  'Eine offene Bibliothek der **Skills** und **Agents**, die ich baue und selbst nutze: Design, Frontend und iOS. Installiere das ganze Set oder nur das, was du brauchst.',
  'Erkenntnisse aus dem Bauen für **Web**, **Mobile** und **KI**, vom Frontend-Handwerk bis zu Growth-Experimenten. Aufgeschrieben, damit du sie nicht auf die harte Tour lernen musst.',
  'Dinge, die ich selbst gestaltet und veröffentlicht habe, von der ersten Skizze bis zum Release: **Mobile Apps**, **Webprodukte** und **Open-Source-Tools**.',
  '**Zehn Jahre** Entwicklung fürs Web, von Kunden-Websites bis zu **Design-Systemen** und **Growth-Experimenten** für Produkte, die Millionen Menschen nutzen.',
  ''
),
(
  'it',
  E'Senior developer specializzato in **Vue.js**, **React.js** e **design system**, con una comprovata esperienza nel realizzare lavori che portano risultati misurabili.\n\nMi piace costruire cose che le persone possono usare davvero: le mie **app mobile** e un repo open source, il mio **AI** Lab, con **skill**, **agent** e **server MCP**. Questo sito le raccoglie tutte.',
  array[
    'Sto costruendo **Jolvo**, il fitness tracker che non ti traccia.',
    'Faccio crescere il mio AI Lab di skill e agent open source.',
    'Growth engineering in Nmbrs Payroll.'
  ],
  'Una libreria aperta delle **skill** e degli **agent** che costruisco e uso nel mio lavoro: design, frontend e iOS. Installa l''intero set o solo quello che ti serve.',
  'Lezioni dal costruire per il **web**, il **mobile** e l''**AI**, dal mestiere del frontend agli esperimenti di growth. Scritte perché tu non debba impararle a tue spese.',
  'Cose che ho progettato e pubblicato da solo, dal primo schizzo al rilascio: **app mobile**, **prodotti web** e **strumenti open source**.',
  '**Dieci anni** di sviluppo per il web, dai siti per i clienti ai **design system** e agli **esperimenti di growth** per prodotti usati da milioni di persone.',
  ''
);

-- Experience (from the previous site) ---------------------------------------

insert into public.experience (id, company, start_date, end_date, sort_order, stack) values
('5e3d0000-0000-4000-8000-000000000001', 'Nmbrs Payroll', '2026-02-01', null, 1, array['javascript', 'typescript', 'vuejs', 'react', 'nextjs', 'git', 'figma', 'html5', 'css3', 'saas', 'playwright', 'google-tag-manager', 'adobe-illustrator', 'adobe-photoshop']),
('5e3d0000-0000-4000-8000-000000000002', 'BookerZzz', '2021-11-01', '2026-01-31', 2, array['javascript', 'typescript', 'vuejs', 'react', 'nextjs', 'git', 'figma', 'jquery', 'html5', 'css3', 'tailwind', 'saas', 'supabase', 'playwright', 'jest', 'google-tag-manager']),
('5e3d0000-0000-4000-8000-000000000003', 'Ritech International', '2021-03-01', '2021-11-01', 3, array['javascript', 'react', 'figma', 'git', 'jquery', 'html5', 'css3', 'saas', 'jest', 'shopify', 'adobe-illustrator', 'adobe-photoshop']),
('5e3d0000-0000-4000-8000-000000000004', 'Optima Italia', '2018-10-01', '2021-03-01', 4, array['javascript', 'react', 'git', 'figma', 'html5', 'css3', 'jquery', 'saas', 'firebase', 'wordpress', 'woo-commerce', 'adobe-illustrator', 'adobe-photoshop', 'jest', 'shopify']),
('5e3d0000-0000-4000-8000-000000000005', 'MEDIAWeb Group', '2016-10-01', '2018-10-01', 5, array['javascript', 'jquery', 'html5', 'css3', 'git', 'wordpress', 'woo-commerce', 'adobe-illustrator', 'adobe-photoshop']);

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
  'Custom websites for clients across Albania and Switzerland: 50+ sites with WordPress, PrestaShop and Shopify, including a year-long Chamber of Commerce project. Promoted to team lead of 4 developers.'),
('5e3d0000-0000-4000-8000-000000000001', 'nl', 'Frontend Growth Engineer',
  'B2B-salarisplatform met meer dan 800K gebruikers. A/B-experimenten, design-systemcomponenten, analytics-tracking en AI-oplossingen op maat voor een multidisciplinair growth-team.'),
('5e3d0000-0000-4000-8000-000000000002', 'nl', 'Senior Frontend Developer',
  'Boekingsplatform in meerdere landen met meer dan 5M maandelijkse gebruikers in 8 Europese markten. Leidde een design system voor 4 platforms, de frontend-architectuur van grote projecten (20% hogere marge) en A/B-tests die de conversie met 13% verhoogden.'),
('5e3d0000-0000-4000-8000-000000000003', 'nl', 'Frontend Developer',
  'E-commerce voor Amerikaanse klanten, waaronder een onderwijsplatform van meer dan $4M en een modewebshop met meer dan 1M gebruikers. Shopify Plus, React-applicaties op maat en geautomatiseerde workflows met Zapier, Klaviyo en externe API''s.'),
('5e3d0000-0000-4000-8000-000000000004', 'nl', 'Frontend Developer',
  'Webplatforms voor een groot telecom- en energiebedrijf met meer dan 600K maandelijkse gebruikers. Bouwde een design system met meer dan 40 componenten en design tokens dat de bedrijfsbrede standaard voor React-ontwikkeling werd.'),
('5e3d0000-0000-4000-8000-000000000005', 'nl', 'Frontend Developer',
  'Websites op maat voor klanten in Albanië en Zwitserland: meer dan 50 sites met WordPress, PrestaShop en Shopify, waaronder een project van een jaar voor de Kamer van Koophandel. Gepromoveerd tot teamleider van 4 developers.'),
('5e3d0000-0000-4000-8000-000000000001', 'de', 'Frontend Growth Engineer',
  'B2B-Lohnabrechnungsplattform mit über 800K Nutzern. A/B-Experimente, Design-System-Komponenten, Analytics-Tracking und maßgeschneiderte KI-Lösungen für ein interdisziplinäres Growth-Team.'),
('5e3d0000-0000-4000-8000-000000000002', 'de', 'Senior Frontend Developer',
  'Länderübergreifende Buchungsplattform mit über 5 Mio. monatlichen Nutzern in 8 europäischen Märkten. Verantwortlich für ein Design-System über 4 Plattformen, die Frontend-Architektur großer Projekte (20 % mehr Marge) und A/B-Tests, die die Conversion um 13 % steigerten.'),
('5e3d0000-0000-4000-8000-000000000003', 'de', 'Frontend Developer',
  'E-Commerce für US-Kunden, darunter eine Bildungsplattform mit über 4 Mio. $ Umsatz und ein Mode-Shop mit über 1 Mio. Nutzern. Shopify Plus, individuelle React-Anwendungen und automatisierte Workflows mit Zapier, Klaviyo und Drittanbieter-APIs.'),
('5e3d0000-0000-4000-8000-000000000004', 'de', 'Frontend Developer',
  'Webplattformen für ein großes Telekommunikations- und Energieunternehmen mit über 600K monatlichen Nutzern. Aufbau eines Design-Systems mit über 40 Komponenten und Design Tokens, das zum unternehmensweiten Standard für die React-Entwicklung wurde.'),
('5e3d0000-0000-4000-8000-000000000005', 'de', 'Frontend Developer',
  'Individuelle Websites für Kunden in Albanien und der Schweiz: über 50 Seiten mit WordPress, PrestaShop und Shopify, darunter ein einjähriges Projekt für die Handelskammer. Beförderung zum Teamleiter von 4 Entwicklern.'),
('5e3d0000-0000-4000-8000-000000000001', 'it', 'Frontend Growth Engineer',
  'Piattaforma B2B per la gestione delle buste paga con oltre 800K utenti. Esperimenti A/B, componenti del design system, tracciamento analytics e soluzioni AI su misura per un team di growth multidisciplinare.'),
('5e3d0000-0000-4000-8000-000000000002', 'it', 'Senior Frontend Developer',
  'Piattaforma di prenotazione multi-paese con oltre 5M di utenti mensili in 8 mercati europei. Ho guidato un design system su 4 piattaforme, l''architettura frontend di progetti importanti (margine +20%) e test A/B che hanno aumentato le conversioni del 13%.'),
('5e3d0000-0000-4000-8000-000000000003', 'it', 'Frontend Developer',
  'E-commerce per clienti statunitensi, tra cui una piattaforma educativa da oltre 4M$ e un e-commerce di moda con oltre 1M di utenti. Shopify Plus, applicazioni React su misura e workflow automatizzati con Zapier, Klaviyo e API di terze parti.'),
('5e3d0000-0000-4000-8000-000000000004', 'it', 'Frontend Developer',
  'Piattaforme web per una grande azienda di telecomunicazioni ed energia con oltre 600K utenti mensili. Ho creato un design system con oltre 40 componenti e design token, diventato lo standard aziendale per lo sviluppo in React.'),
('5e3d0000-0000-4000-8000-000000000005', 'it', 'Frontend Developer',
  'Siti web su misura per clienti in Albania e Svizzera: oltre 50 siti con WordPress, PrestaShop e Shopify, tra cui un progetto di un anno per la Camera di Commercio. Promosso a team lead di 4 sviluppatori.');

-- Media and photo -------------------------------------------------------------
-- The file itself is uploaded from supabase/seed-media by the storage bucket config.

insert into public.media (id, path, width, height, alt) values
('f0700000-0000-4000-8000-000000000001', '2026/12/f0700000-0000-4000-8000-000000000001.png', 1000, 1000,
  '{"en": "Sidi Xhoxhaj, smiling, in a striped shirt on a street in Rome", "nl": "Sidi Xhoxhaj, lachend, in een gestreept overhemd op straat in Rome", "de": "Sidi Xhoxhaj lächelnd im gestreiften Hemd auf einer Straße in Rom", "it": "Sidi Xhoxhaj sorridente, con una camicia a righe, in una strada di Roma"}');

update public.site_settings set photo_path = '2026/12/f0700000-0000-4000-8000-000000000001.png';

-- Skill overrides ------------------------------------------------------------------

insert into public.skill_overrides (slug, featured, sort_order, category) values
('ios-hig-design', true, 1, 'Design');

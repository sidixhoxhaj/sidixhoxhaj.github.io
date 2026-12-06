import { describe, expect, it } from 'vitest';
import { publishChecklist, writtenTranslations, type ChecklistInput } from './checklist';

const en = { locale: 'en', title: 'Title', summary: 'Summary', body_md: 'Body text.', meta_description: 'Meta.' };
const empty = { locale: 'nl', title: '', summary: '', body_md: '', meta_description: '' };
const ready: ChecklistInput = {
  slug: 'a-good-slug',
  slugTaken: false,
  coverPath: '2026/12/0b6c1f9e-6c2e-4a8e-9a51-1f2d3c4b5a69.webp',
  coverAlt: 'A desk',
  translations: [en, empty],
};

function failing(input: ChecklistInput): string[] {
  return publishChecklist(input)
    .filter((item) => !item.ok)
    .map((item) => item.id);
}

describe('publishChecklist', () => {
  it('passes a complete English article; empty languages are not published', () => {
    expect(failing(ready)).toEqual([]);
    expect(writtenTranslations(ready.translations).map((t) => t.locale)).toEqual(['en']);
  });

  it('needs English and a title and summary in every written language', () => {
    expect(failing({ ...ready, translations: [{ ...en, locale: 'nl' }] })).toEqual(['english']);
    const items = publishChecklist({ ...ready, translations: [en, { ...empty, body_md: 'Alleen tekst.' }] });
    expect(items.find((item) => item.id === 'text')).toMatchObject({ ok: false, detail: 'Missing in NL.' });
  });

  it('limits the meta description to 160 characters', () => {
    expect(failing({ ...ready, translations: [{ ...en, meta_description: 'x'.repeat(161) }] })).toEqual(['meta']);
    expect(failing({ ...ready, translations: [{ ...en, meta_description: 'x'.repeat(160) }] })).toEqual([]);
  });

  it('needs a cover with alt text and alt text on body images', () => {
    expect(failing({ ...ready, coverPath: null })).toEqual(['cover']);
    expect(failing({ ...ready, coverAlt: ' ' })).toEqual(['alt']);
    expect(failing({ ...ready, translations: [{ ...en, body_md: 'See ![](/a.png)' }] })).toEqual(['alt']);
    expect(failing({ ...ready, translations: [{ ...en, body_md: 'See ![A chart](/a.png)' }] })).toEqual([]);
  });

  it('needs a unique lowercase slug', () => {
    expect(failing({ ...ready, slug: 'Not OK' })).toEqual(['slug']);
    expect(failing({ ...ready, slugTaken: true })).toEqual(['slug']);
  });

  it('finds placeholder text', () => {
    const items = publishChecklist({ ...ready, translations: [{ ...en, body_md: 'Intro [ADD LINK] here.' }] });
    expect(items.find((item) => item.id === 'placeholders')).toMatchObject({ ok: false, detail: 'EN: [ADD LINK]' });
  });
});

import { describe, expect, it } from 'vitest';
import { projectChecklist, type ProjectChecklistInput, type ProjectChecklistTranslation } from './projectChecklist';

const en: ProjectChecklistTranslation = {
  locale: 'en',
  name: 'Fit',
  tagline: 'A workout logger',
  idea: '',
  role: '',
  next: '',
  features: [],
};

const ok: ProjectChecklistInput = {
  slug: 'fit',
  slugTaken: false,
  coverPath: '2026/12/0b6c0000-0000-0000-0000-000000000000.png',
  images: [{ path: 'a', alt: 'Home screen' }],
  translations: [en, { ...en, locale: 'nl', name: '', tagline: '' }],
};

const failing = (input: ProjectChecklistInput) =>
  projectChecklist(input)
    .filter((i) => !i.ok)
    .map((i) => i.id);

describe('projectChecklist', () => {
  it('passes a complete project; an empty language is not published', () => {
    expect(failing(ok)).toEqual([]);
  });
  it('needs English', () => {
    expect(failing({ ...ok, translations: [{ ...en, locale: 'nl' }] })).toContain('english');
  });
  it('needs name and tagline in each written language', () => {
    const nl = { ...en, locale: 'nl', tagline: '' };
    expect(failing({ ...ok, translations: [en, nl] })).toEqual(['text']);
  });
  it('counts features as text', () => {
    const de = { ...en, locale: 'de', name: '', tagline: '', features: [{ title: 'Timer', description: '' }] };
    expect(failing({ ...ok, translations: [en, de] })).toEqual(['text']);
  });
  it('needs a cover', () => {
    expect(failing({ ...ok, coverPath: null })).toEqual(['cover']);
  });
  it('needs English alt text on every image', () => {
    expect(failing({ ...ok, images: [...ok.images, { path: 'b', alt: ' ' }] })).toEqual(['alt']);
  });
  it('needs a valid, unused slug', () => {
    expect(failing({ ...ok, slug: 'Bad Slug' })).toEqual(['slug']);
    expect(failing({ ...ok, slugTaken: true })).toEqual(['slug']);
  });
  it('rejects [placeholders] in any field, including features', () => {
    const t = { ...en, features: [{ title: 'Timer', description: '[DESCRIBE]' }] };
    expect(failing({ ...ok, translations: [t] })).toEqual(['placeholders']);
  });
});

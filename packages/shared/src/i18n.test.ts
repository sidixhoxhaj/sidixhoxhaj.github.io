import { describe, expect, it } from 'vitest';
import { messages, t } from './i18n';
import { LOCALES } from './locales';

function flatten(value: unknown, prefix = ''): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return { [prefix]: value };
  return Object.entries(value).reduce<Record<string, unknown>>(
    (all, [key, child]) => ({ ...all, ...flatten(child, prefix ? `${prefix}.${key}` : key) }),
    {},
  );
}

const reference = flatten(messages.en);

describe('UI strings', () => {
  it.each(LOCALES)('%s has exactly the English keys', (locale) => {
    expect(Object.keys(flatten(messages[locale])).sort()).toEqual(Object.keys(reference).sort());
  });

  it.each(LOCALES)('%s has no empty strings', (locale) => {
    for (const [key, value] of Object.entries(flatten(messages[locale]))) {
      expect(typeof value === 'string' && value.trim().length > 0, `${locale}: ${key}`).toBe(true);
    }
  });

  it('fills placeholders', () => {
    expect(t('nl', 'language.menuLabel', { language: 'Nederlands' })).toBe('Taal: Nederlands');
  });
});

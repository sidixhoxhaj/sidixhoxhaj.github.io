import { describe, expect, it } from 'vitest';
import { isValidSlug, slugify } from './slug';

describe('slugify', () => {
  it.each([
    ['Hello World', 'hello-world'],
    ['  Building AI skills & agents!  ', 'building-ai-skills-and-agents'],
    ["Don't track me", 'dont-track-me'],
    ['Çfarë mësova këtë vit', 'cfare-mesova-kete-vit'],
    ['Één café, twee ideeën', 'een-cafe-twee-ideeen'],
    ['Straße & Øl', 'strasse-and-ol'],
    ['SwiftUI --- Liquid Glass', 'swiftui-liquid-glass'],
    ['iOS 26: what changed?', 'ios-26-what-changed'],
  ])('%s → %s', (input, expected) => {
    expect(slugify(input)).toBe(expected);
    expect(isValidSlug(expected)).toBe(true);
  });

  it('rejects invalid slugs', () => {
    for (const slug of ['', 'Upper', 'double--hyphen', '-leading', 'trailing-', 'spa ce', 'ë']) {
      expect(isValidSlug(slug)).toBe(false);
    }
  });
});

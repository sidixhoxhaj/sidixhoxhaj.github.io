import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeForSearch } from './search';

describe('normalizeForSearch', () => {
  it('lowers case and drops accents', () => {
    expect(normalizeForSearch('Caffè GRÖSSE ideeën')).toBe('caffe grosse ideeen');
  });
});

describe('matchesQuery', () => {
  const text = 'Example article 4: A/B tests that matter. Growth';

  it('matches every word in any order', () => {
    expect(matchesQuery(text, 'tests growth')).toBe(true);
    expect(matchesQuery(text, 'GROWTH   a/b')).toBe(true);
  });

  it('fails when one word is missing', () => {
    expect(matchesQuery(text, 'tests swiftui')).toBe(false);
  });

  it('treats an empty query as a match', () => {
    expect(matchesQuery(text, '   ')).toBe(true);
  });

  it('ignores accents on both sides', () => {
    expect(matchesQuery('Café notes', 'cafe')).toBe(true);
    expect(matchesQuery('Cafe notes', 'café')).toBe(true);
  });
});

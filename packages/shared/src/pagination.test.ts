import { describe, expect, it } from 'vitest';
import { pageCount, pageLinks, pagePath, pageSlice } from './pagination';

describe('pageCount', () => {
  it('rounds up and never returns zero', () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(10, 10)).toBe(1);
    expect(pageCount(11, 10)).toBe(2);
    expect(pageCount(60, 12)).toBe(5);
  });
});

describe('pageSlice', () => {
  it('returns the items of one page', () => {
    const items = Array.from({ length: 25 }, (_, i) => i);
    expect(pageSlice(items, 1, 10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(pageSlice(items, 3, 10)).toEqual([20, 21, 22, 23, 24]);
    expect(pageSlice(items, 4, 10)).toEqual([]);
  });
});

describe('pagePath', () => {
  it('keeps page 1 at the list path', () => {
    expect(pagePath('/writing/', 1)).toBe('/writing/');
    expect(pagePath('/writing/', 2)).toBe('/writing/page/2/');
    expect(pagePath('/writing/topic/ai/', 3)).toBe('/writing/topic/ai/page/3/');
  });
});

describe('pageLinks', () => {
  it('lists every page when there are few', () => {
    expect(pageLinks(1, 1)).toEqual([1]);
    expect(pageLinks(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('skips pages with gaps when there are many', () => {
    expect(pageLinks(1, 12)).toEqual([1, 2, 'gap', 12]);
    expect(pageLinks(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
    expect(pageLinks(12, 12)).toEqual([1, 'gap', 11, 12]);
    expect(pageLinks(3, 12)).toEqual([1, 2, 3, 4, 'gap', 12]);
  });
});

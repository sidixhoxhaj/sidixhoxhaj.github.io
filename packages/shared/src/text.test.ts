import { describe, expect, it } from 'vitest';
import { countWords, findPlaceholders, hasPlaceholders, readingMinutes } from './text';

describe('countWords', () => {
  it('counts words in plain text and Markdown', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('## Problem\n\nThe **build** was _slow_.')).toBe(5);
    expect(countWords('Read [the docs](https://example.com) first.')).toBe(4);
  });

  it('skips code, images and directives', () => {
    const md =
      'Intro text here.\n\n```ts\nconst a = 1;\n```\n\n![alt text](x.png)\n\n::skill{slug="ios-hig-design"}\n\nRun `pnpm dev` now.';
    expect(countWords(md)).toBe(5);
  });

  it('counts Albanian and Dutch words', () => {
    expect(countWords('Çfarë mësova: ideeën en één café.')).toBe(6);
  });
});

describe('readingMinutes', () => {
  it('rounds to whole minutes, at least one', () => {
    expect(readingMinutes(0)).toBe(0);
    expect(readingMinutes(10)).toBe(1);
    expect(readingMinutes(450)).toBe(2);
    expect(readingMinutes(1000)).toBe(4);
  });
});

describe('findPlaceholders', () => {
  it('finds bracketed placeholders', () => {
    expect(findPlaceholders('Hi [YOUR NAME], see [DATE].')).toEqual(['[YOUR NAME]', '[DATE]']);
    expect(hasPlaceholders('[x] min read')).toBe(true);
  });

  it('ignores links, images, references and code', () => {
    const md =
      'See [docs](https://x.dev), ![shot](a.png), [ref][1] and `arr[0]`.\n\n```\nconst a = [1, 2];\n```\n\n[1]: https://x.dev';
    expect(findPlaceholders(md)).toEqual([]);
  });
});

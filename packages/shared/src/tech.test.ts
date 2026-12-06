import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TECH_KEYS, TECHS } from './tech';

describe('TECHS', () => {
  it.each(TECH_KEYS)('%s has a display name and an icon on the site', (key) => {
    expect(TECHS[key].trim()).not.toBe('');
    expect(existsSync(new URL(`../../../apps/site/src/icons/tech/${key}.svg`, import.meta.url))).toBe(true);
  });
});

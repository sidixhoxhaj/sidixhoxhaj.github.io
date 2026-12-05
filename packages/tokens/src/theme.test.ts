import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colors, layout, radius } from './index';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

function cssVar(name: string): string | undefined {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  return match?.[1]?.trim();
}

describe('theme.css', () => {
  it.each(Object.entries(colors))('matches color %s', (name, value) => {
    expect(cssVar(`color-${name}`)?.toLowerCase()).toBe(value.toLowerCase());
  });

  it.each(Object.entries(radius))('matches radius %s', (name, value) => {
    expect(cssVar(`radius-${name}`)).toBe(value);
  });

  it('matches the layout tokens', () => {
    expect(cssVar('container-content')).toBe(layout.content);
    expect(cssVar('spacing-gutter')).toBe(layout.gutter);
  });
});

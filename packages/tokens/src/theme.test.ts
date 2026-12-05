import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colors, darkColors, layout, radius } from './index';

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

  it.each(Object.entries(darkColors))('matches dark color %s', (name, value) => {
    const dark = css.slice(css.search(/\[data-theme=['"]dark['"]\]/));
    const match = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(dark);
    expect(match?.[1]?.trim().toLowerCase()).toBe(value.toLowerCase());
  });

  it('matches the layout tokens', () => {
    expect(cssVar('container-content')).toBe(layout.content);
    expect(cssVar('spacing-gutter')).toBe(layout.gutter);
  });
});

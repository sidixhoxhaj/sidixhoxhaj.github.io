import { describe, expect, it } from 'vitest';
import { colors, darkColors, type ColorToken } from './index';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** [text, background, minimum ratio]: 4.5 for body text, 3 for large display text. */
const PAIRS: [ColorToken, ColorToken, number][] = [
  ['ink', 'bg', 4.5],
  ['ink-body', 'bg', 4.5],
  ['ink-muted', 'bg', 4.5],
  ['ink-subtle', 'bg', 4.5],
  ['ink', 'surface', 4.5],
  ['ink-muted', 'surface', 4.5],
  ['ink-subtle', 'surface', 4.5],
  ['footer-ink', 'footer', 4.5],
  ['footer-muted', 'footer', 4.5],
  ['on-accent', 'accent', 4.5],
  ['code-ink', 'code', 4.5],
  ['code-muted', 'code', 4.5],
  ['bg', 'ink', 4.5],
  // Green text and link underlines on the page ("Link copied", hover states, title dots).
  ['accent-ink', 'bg', 4.5],
  ['accent-ink', 'surface', 4.5],
  // Lime underlines and arrows in the footer, which is dark in both themes.
  ['accent', 'footer', 3],
];

describe.each([
  ['light', colors],
  ['dark', darkColors],
] as const)('%s theme contrast', (_name, palette) => {
  it.each(PAIRS)('%s on %s', (text, background, minimum) => {
    expect(contrast(palette[text], palette[background])).toBeGreaterThanOrEqual(minimum);
  });
});

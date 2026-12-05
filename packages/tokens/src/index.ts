/**
 * Design tokens from the Editorial pages of the design canvas.
 * theme.css mirrors these values for Tailwind; a test keeps the two in step.
 */

export const colors = {
  /** Page background */
  bg: '#F6F6F3',
  /** Cards and raised surfaces */
  surface: '#FFFFFF',
  /** Primary text */
  ink: '#111111',
  /** Body copy on the page background */
  'ink-body': '#333333',
  /** Secondary text */
  'ink-muted': '#555555',
  /** Meta text: dates, labels */
  'ink-subtle': '#666666',
  /** Rules between list items and sections */
  rule: '#D6D6D0',
  /** Card borders and the photo placeholder */
  'card-border': '#E4E4DE',
  /** Footer background */
  footer: '#111111',
  /** Footer text */
  'footer-ink': '#F6F6F3',
  /** Footer secondary text */
  'footer-muted': '#A1A1A1',
  /** Lime highlight behind dark text */
  accent: '#C8F169',
  /** Logo dot and small accents on light backgrounds */
  'accent-ink': '#5E8A00',
  /** Text on the lime accent; dark in both themes */
  'on-accent': '#111111',
  /** Code blocks and install commands */
  code: '#111111',
  'code-ink': '#F6F6F3',
  'code-muted': '#8A8A8A',
} as const;

/**
 * Dark theme, derived from the light one: near-black ground, light text,
 * the same lime accent. Every text pair passes WCAG AA (theme.test.ts).
 */
export const darkColors: Record<keyof typeof colors, string> = {
  bg: '#121211',
  surface: '#1C1C1A',
  ink: '#F2F2EE',
  'ink-body': '#D9D9D3',
  'ink-muted': '#B4B4AC',
  'ink-subtle': '#A3A39B',
  rule: '#3A3A35',
  'card-border': '#2C2C29',
  footer: '#000000',
  'footer-ink': '#F2F2EE',
  'footer-muted': '#A1A1A1',
  accent: '#C8F169',
  'accent-ink': '#C8F169',
  'on-accent': '#111111',
  code: '#000000',
  'code-ink': '#F2F2EE',
  'code-muted': '#9A9A92',
};

export const fonts = {
  display: "'Space Grotesk', system-ui, sans-serif",
  body: 'Inter, system-ui, sans-serif',
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

export const radius = {
  card: '4px',
  button: '6px',
  pill: '999px',
} as const;

export const layout = {
  /** Content max width */
  content: '1200px',
  /** Side padding of the content column */
  gutter: '40px',
} as const;

export type ColorToken = keyof typeof colors;

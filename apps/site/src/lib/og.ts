import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { colors } from '@sx/tokens';
import satori from 'satori';
import sharp from 'sharp';

const require = createRequire(import.meta.url);

interface Node {
  type: string;
  key: null;
  props: {
    style?: Record<string, string | number> | undefined;
    children?: (Node | string)[] | Node | string | undefined;
  };
}

const el = (type: string, style: Node['props']['style'], children?: Node['props']['children']): Node => ({
  type,
  key: null,
  props: { style, children },
});

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700; style: 'normal' }[]> | undefined;

function loadFonts() {
  fonts ??= Promise.all([
    readFile(require.resolve('@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff')).then((data) => ({
      name: 'Space Grotesk',
      data,
      weight: 700 as const,
      style: 'normal' as const,
    })),
    readFile(require.resolve('@fontsource/inter/files/inter-latin-500-normal.woff')).then((data) => ({
      name: 'Inter',
      data,
      weight: 500 as const,
      style: 'normal' as const,
    })),
  ]);
  return fonts;
}

export interface OgInput {
  /** Small label above the title, e.g. "Writing · AI". Empty for the default image. */
  eyebrow: string;
  title: string;
}

/** 1200×630 PNG in the site's light style. */
export async function renderOg({ eyebrow, title }: OgInput): Promise<Buffer> {
  const size = title.length > 60 ? 64 : title.length > 30 ? 80 : 104;
  const tree = el(
    'div',
    {
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '72px 80px',
      backgroundColor: colors.bg,
      color: colors.ink,
      fontFamily: 'Inter',
    },
    [
      el(
        'div',
        {
          display: 'flex',
          fontSize: 28,
          fontWeight: 500,
          color: colors['ink-muted'],
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
        },
        eyebrow || ' ',
      ),
      el(
        'div',
        {
          display: 'flex',
          fontFamily: 'Space Grotesk',
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.02,
          letterSpacing: '-0.04em',
        },
        title,
      ),
      el(
        'div',
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: `4px solid ${colors.ink}`,
          paddingTop: 28,
        },
        [
          el(
            'div',
            { display: 'flex', fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 36, letterSpacing: '-0.02em' },
            ['Sidi Xhoxhaj', el('span', { color: colors['accent-ink'] }, '.')],
          ),
          el('div', { display: 'flex', width: 120, height: 20, backgroundColor: colors.accent }),
        ],
      ),
    ],
  );
  const svg = await satori(tree, { width: 1200, height: 630, fonts: await loadFonts() });
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}

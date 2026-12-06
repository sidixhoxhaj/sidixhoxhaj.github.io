/** Tools that have an icon on the site (apps/site/src/icons/tech/{key}.svg), with their display names. */
export const TECHS = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  vuejs: 'Vue.js',
  react: 'React',
  nextjs: 'Next.js',
  html5: 'HTML5',
  css3: 'CSS3',
  saas: 'Sass',
  tailwind: 'Tailwind CSS',
  jquery: 'jQuery',
  supabase: 'Supabase',
  firebase: 'Firebase',
  git: 'Git',
  jest: 'Jest',
  playwright: 'Playwright',
  'google-tag-manager': 'Google Tag Manager',
  figma: 'Figma',
  'adobe-illustrator': 'Adobe Illustrator',
  'adobe-photoshop': 'Adobe Photoshop',
  shopify: 'Shopify',
  wordpress: 'WordPress',
  'woo-commerce': 'WooCommerce',
} as const;

export type Tech = keyof typeof TECHS;

export const TECH_KEYS = Object.keys(TECHS) as [Tech, ...Tech[]];

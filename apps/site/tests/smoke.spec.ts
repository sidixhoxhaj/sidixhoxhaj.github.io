import { expect, test, type Page } from '@playwright/test';

const LOCALES = ['en', 'nl', 'de', 'it'] as const;

// Seed content (supabase/seed.sql) plus the sample skill in fixtures/ai-lab.
const ROUTES = [
  '/',
  '/career/',
  '/ai/',
  '/ai/type/skill/',
  '/ai/example-skill/',
  '/writing/',
  '/writing/topic/ai/',
  '/writing/example-article/',
  '/work/',
  '/work/kind/open_source/',
  '/work/example-project/',
];

/** Collects CSP violations and script errors while a page loads. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** Skip the first-visit loader so pages can be checked right away. */
async function skipIntro(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('sx-intro', '1');
  });
}

for (const locale of LOCALES) {
  for (const route of ROUTES) {
    // English sits at the root; the other languages get a prefix.
    const path = locale === 'en' ? route : `/${locale}${route}`;

    test(`${path} renders`, async ({ page }) => {
      await skipIntro(page);
      const errors = watchErrors(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://sidixhoxhaj.github.io${path}`,
      );
      expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBe(LOCALES.length + 1);
      expect(errors).toEqual([]);
    });

    test(`${path} has no horizontal scroll at 375px`, async ({ page }) => {
      await skipIntro(page);
      await page.setViewportSize({ width: 375, height: 800 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test('the old /en/ address sends visitors to the root', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/');
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('the loader shows on the first visit only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/intro/);
  await expect(page.locator('.loader')).toBeHidden({ timeout: 2500 });
  await page.goto('/career/');
  await expect(page.locator('html')).not.toHaveClass(/intro/);
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/intro/);
});

test('untranslated text falls back to English with a note', async ({ page }) => {
  await skipIntro(page);
  // The sample article is English-only in the seed, so German shows it in English.
  await page.goto('/de/writing/example-article/');
  await expect(page.getByText('Noch nicht übersetzt', { exact: false })).toBeVisible();
});

// The seed has one published example article and project, so Writing and Work show everywhere.
// (With none published they are hidden: see hasArticles and hasProjects in src/lib/content.ts.)
test('Writing and Work show when they have content', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Writing' })).toHaveCount(1);
  await expect(nav.getByRole('link', { name: 'Work' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Writing', exact: true })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Work', exact: true })).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'RSS' })).toHaveCount(1);
  // Each Home section shows how many items it has.
  await expect(page.getByText('1 article', { exact: true })).toBeVisible();
  await expect(page.getByText('1 item', { exact: true })).toBeVisible();
  await expect(page.getByText('1 project', { exact: true })).toBeVisible();
});

test('drafts are never built', async ({ page }) => {
  const response = await page.goto('/writing/seed-draft-article/');
  expect(response?.status()).toBe(404);
});

test('the theme toggle switches to dark and remembers it', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/');
  await page.getByRole('button', { name: /dark theme/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the language menu links to the same page in Dutch', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/ai/');
  await page.getByRole('button', { name: /language/i }).click();
  await page.getByRole('link', { name: 'Nederlands' }).click();
  await expect(page).toHaveURL(/\/nl\/ai\/$/);
});

test('robots.txt follows the AI crawler setting and the build points to the sitemap', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Sitemap: ');
  // The local settings allow AI crawlers, so none is blocked.
  expect(body).not.toContain('User-agent: GPTBot');
});

test('machine-readable files are served', async ({ request }) => {
  for (const file of [
    '/robots.txt',
    '/sitemap-index.xml',
    '/rss.xml',
    '/llms.txt',
    '/llms-full.txt',
    '/writing/example-article.md',
    '/og/default.png',
  ]) {
    const response = await request.get(file);
    expect(response.status(), file).toBe(200);
  }
});

test('on phones the menu button opens and closes the full-screen menu', async ({ page }) => {
  await skipIntro(page);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/ai/');
  const menuButton = page.getByRole('button', { name: 'Menu' });
  await menuButton.click();
  const dialog = page.getByRole('dialog', { name: 'Main' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'AI Lab' })).toHaveAttribute('aria-current', 'page');
  await expect(dialog.getByRole('link', { name: 'Career' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(menuButton).toBeFocused();
});

// The seed has one article, project and skill: everything fits on one page and in one category,
// so neither the pager nor the filters show. (Paging maths is unit-tested in packages/shared.)
test('short lists have no pager and no filters', async ({ page }) => {
  await skipIntro(page);
  for (const path of ['/writing/', '/work/', '/ai/']) {
    await page.goto(path);
    await expect(page.getByRole('navigation', { name: 'Pages' })).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: /^Filter by/ })).toHaveCount(0);
  }
});

test('the list search finds items and hides the list while searching', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/ai/');
  const search = page.getByRole('searchbox', { name: 'Search AI Lab' });
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await search.fill('example skill');
  await expect(page.getByRole('status')).toHaveText('1 result');
  await expect(page.locator('#ai-list')).toBeHidden();
  await search.fill('zzzz');
  await expect(page.getByRole('status')).toContainText('Nothing found');
  await search.press('Escape');
  await expect(page.locator('#ai-list')).toBeVisible();
});

test('footer links open in a new tab', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/');
  const links = page.getByRole('contentinfo').getByRole('link');
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAccessibleName(/opens in a new tab/);
  }
});

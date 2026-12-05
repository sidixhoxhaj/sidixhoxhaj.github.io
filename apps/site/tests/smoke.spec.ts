import { expect, test, type Page } from '@playwright/test';

const LOCALES = ['en', 'nl', 'sq'] as const;

// Seed content (supabase/seed.sql) plus the sample skill in fixtures/ai-lab.
const ROUTES = [
  '/',
  '/about/',
  '/ai/',
  '/ai/example-skill/',
  '/writing/',
  '/writing/seed-published-article/',
  '/writing/seed-english-only-article/',
  '/work/',
  '/work/jolvo/',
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
    const path = `/${locale}${route}`;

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
      expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBe(4);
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

test('the root sends visitors to /en/', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/en\/$/);
});

test('the loader shows on the first visit only', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveClass(/intro/);
  await expect(page.locator('.loader')).toBeHidden({ timeout: 2500 });
  await page.goto('/en/about/');
  await expect(page.locator('html')).not.toHaveClass(/intro/);
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/intro/);
});

test('an untranslated article falls back to English with a note', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/nl/writing/seed-english-only-article/');
  await expect(page.getByText('Nog niet vertaald', { exact: false })).toBeVisible();
  await expect(page.locator('h1')).toHaveAttribute('lang', 'en');
});

test('drafts are never built', async ({ page }) => {
  const response = await page.goto('/en/writing/seed-draft-article/');
  expect(response?.status()).toBe(404);
});

test('the theme toggle switches to dark and remembers it', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/en/');
  await page.getByRole('button', { name: /dark theme/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the language menu links to the same page in Dutch', async ({ page }) => {
  await skipIntro(page);
  await page.goto('/en/work/');
  await page.getByRole('button', { name: /language/i }).click();
  await page.getByRole('link', { name: 'Nederlands' }).click();
  await expect(page).toHaveURL(/\/nl\/work\/$/);
});

test('machine-readable files are served', async ({ request }) => {
  for (const file of [
    '/robots.txt',
    '/sitemap-index.xml',
    '/rss.xml',
    '/llms.txt',
    '/llms-full.txt',
    '/en/writing/seed-published-article.md',
    '/og/default.png',
  ]) {
    const response = await request.get(file);
    expect(response.status(), file).toBe(200);
  }
});

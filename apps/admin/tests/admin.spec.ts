import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, tryInsertArticleAs, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin, PNG } from './helpers';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];

test.afterAll(async () => {
  await cleanUp(users, prefix);
});

test('signed out, Articles redirects to the login screen', async ({ page }) => {
  await page.goto('/articles');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
});

test('the login page shows the intro loader every time it opens', async ({ page }) => {
  for (let visit = 0; visit < 2; visit += 1) {
    await page.goto('/login');
    await expect(page.getByTestId('intro-loader')).toBeVisible();
    await expect(page.getByTestId('intro-loader')).toContainText('Sidi Xhoxhaj.');
    await expect(page.getByTestId('intro-loader')).toHaveCount(0, { timeout: 4000 });
  }
});

test('an admin sets up two-factor login and lands on Overview', async ({ page }) => {
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening), Sidi$/, level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Articles' }).first().click();
  await expect(page).toHaveURL(/\/articles$/);
  await expect(page.getByRole('heading', { name: 'Articles', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'New article' })).toBeVisible();
});

test('a non-admin sees no access and the database refuses writes', async ({ page }) => {
  const user = await createTestUser({ admin: false });
  users.push(user);
  const secret = await firstLogin(page, user);
  await expect(page.getByRole('heading', { name: 'No admin access' })).toBeVisible();
  const refusal = await tryInsertArticleAs(user, secret);
  expect(refusal).toMatch(/row-level security/i);
});

test('write an article in four languages, reload, and publish it', async ({ page }) => {
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await expect(page).toHaveURL(/\/overview$/);
  await page.goto('/articles');

  const slug = `${prefix}-four-languages`;
  const status = page.getByTestId('save-status');
  await page.getByRole('link', { name: 'New article' }).click();
  await expect(page).toHaveURL(/\/articles\/new$/);

  await page.getByLabel('Title', { exact: true }).fill(`${prefix} four languages`);
  await page.getByLabel('Summary').fill('A short English summary.');
  await page.getByRole('textbox', { name: 'Text (English)' }).fill('English body text for the article.');
  await expect(page.getByLabel('Slug')).toHaveValue(slug);
  await expect(status).toContainText('Saved', { timeout: 15_000 });
  await expect(page).toHaveURL(/\/articles\/[0-9a-f-]{36}$/);
  const editorUrl = page.url();

  const titles = { Nederlands: 'Nederlandse titel', Deutsch: 'Deutscher Titel', Italiano: 'Titolo italiano' };
  for (const [tab, title] of Object.entries(titles)) {
    await page.getByRole('tab', { name: new RegExp(tab) }).click();
    await page.getByRole('button', { name: 'Copy from English' }).click();
    await page.getByLabel('Title', { exact: true }).fill(`${prefix} ${title}`);
    await page.getByLabel('Title', { exact: true }).blur();
    await expect(status).toContainText('Saved', { timeout: 15_000 });
  }

  await page.goto(editorUrl);
  for (const [tab, title] of Object.entries(titles)) {
    await page.getByRole('tab', { name: new RegExp(tab) }).click();
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue(`${prefix} ${title}`);
  }
  await page.getByRole('tab', { name: /English/ }).click();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue(`${prefix} four languages`);

  // Publish is blocked until the checklist passes (no cover yet).
  const publish = page.getByRole('button', { name: 'Publish', exact: true });
  await expect(publish).toBeDisabled();
  await expect(page.getByTestId('checklist')).toContainText('Cover image set');

  await page.locator('#cover-file').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG });
  await page.getByLabel('Alt text (English)').fill('A single pixel used as a test cover.');
  await page.getByLabel(/^Meta description/).fill('A short description for search results.');
  await expect(publish).toBeEnabled({ timeout: 15_000 });
  await publish.click();
  await expect(page.getByRole('status').filter({ hasText: 'Published.' })).toBeVisible();
  await expect(page.getByText('Published', { exact: true }).first()).toBeVisible();

  await page.getByRole('link', { name: 'Articles' }).first().click();
  await expect(page.getByRole('link', { name: new RegExp(`${prefix} four languages`) })).toBeVisible();
});

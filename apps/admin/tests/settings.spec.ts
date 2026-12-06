import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, restoreSite, snapshotSite, type SiteSnapshot, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin, PNG } from './helpers';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];
let snapshot: SiteSnapshot | undefined;

// Settings are one shared row: put everything back when the tests are done.
test.beforeAll(async () => {
  snapshot = await snapshotSite();
});

test.afterAll(async () => {
  if (snapshot) await restoreSite(snapshot);
  await cleanUp(users);
});

test('edit the site text, photo, experience, social links and search settings, and see them again after a reload', async ({
  page,
}) => {
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await expect(page).not.toHaveURL(/\/login$/);
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  const status = page.getByTestId('save-status');
  const saved = () => expect(status).toContainText('Saved', { timeout: 15_000 });

  // Home intro in English and Dutch, and a Now item.
  await page.getByLabel('Home intro').fill(`${prefix} English intro with **bold** words.`);
  await page.getByRole('button', { name: 'Add now item' }).click();
  const nowItems = page.getByLabel(/^Now item \d+$/);
  await nowItems.last().fill(`${prefix} now item`);
  await page.getByRole('tab', { name: /Nederlands/ }).click();
  await page.getByLabel('Home intro').fill(`${prefix} Nederlandse introductie.`);
  await saved();

  // Photo with a description.
  const before = await page.locator('img[src*="/media/"]').first().getAttribute('src');
  await page.locator('#photo-file').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.locator('img[src*="/media/"]').first()).not.toHaveAttribute('src', before ?? '');
  await page.getByLabel('Photo description (Nederlands)').fill(`${prefix} foto`);
  await saved();

  // A role with a stack item and a Dutch role (the Dutch tab is still selected).
  await page.getByRole('button', { name: 'Add role' }).click();
  const form = page.getByRole('form', { name: 'New role' });
  await form.getByLabel('Company').fill(`${prefix} Company`);
  await form.getByLabel('Start month').fill('2024-03');
  await form.getByText('TypeScript', { exact: true }).click();
  await form.getByLabel('Role', { exact: true }).fill(`${prefix} Nederlandse rol`);
  await page.getByRole('tab', { name: /English/ }).click();
  await form.getByLabel('Role', { exact: true }).fill(`${prefix} Engineer`);
  await form.getByRole('button', { name: 'Add role' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: `${prefix} Company` })).toContainText('Mar 2024 to now');

  // Social links: an email address is refused, a profile link is kept.
  const linkedin = page.getByLabel('LinkedIn', { exact: true });
  await linkedin.fill('mailto:me@example.com');
  await expect(page.getByRole('alert').filter({ hasText: 'Email addresses and phone numbers' })).toBeVisible();
  await expect(status).toContainText('Fix the social links', { timeout: 15_000 });
  await linkedin.fill(`https://www.linkedin.com/in/${prefix}`);
  await page.getByLabel('GitHub', { exact: true }).fill('http://github.com/nope');
  await expect(page.getByRole('alert').filter({ hasText: 'must start with https://' })).toBeVisible();
  await page.getByLabel('GitHub', { exact: true }).fill(`https://github.com/${prefix}`);

  // Search and AI.
  const crawlers = page.getByRole('switch', { name: 'Allow AI crawlers' });
  await crawlers.setChecked(false);
  await page.getByLabel('Google Search Console verification').fill(`${prefix}-google`);
  await saved();

  // Everything is still there after a reload.
  await page.reload();
  await expect(page.getByLabel('Home intro')).toHaveValue(`${prefix} English intro with **bold** words.`);
  await expect(page.getByLabel(/^Now item \d+$/).last()).toHaveValue(`${prefix} now item`);
  await expect(page.getByLabel('LinkedIn', { exact: true })).toHaveValue(`https://www.linkedin.com/in/${prefix}`);
  await expect(page.getByLabel('GitHub', { exact: true })).toHaveValue(`https://github.com/${prefix}`);
  await expect(page.getByRole('switch', { name: 'Allow AI crawlers' })).not.toBeChecked();
  await expect(page.getByLabel('Google Search Console verification')).toHaveValue(`${prefix}-google`);
  await expect(page.getByRole('listitem').filter({ hasText: `${prefix} Company` })).toContainText(`${prefix} Engineer`);
  await page.getByRole('tab', { name: /Nederlands/ }).click();
  await expect(page.getByLabel('Home intro')).toHaveValue(`${prefix} Nederlandse introductie.`);
  await expect(page.getByLabel('Photo description (Nederlands)')).toHaveValue(`${prefix} foto`);
  await expect(page.getByRole('listitem').filter({ hasText: `${prefix} Company` })).toContainText(
    `${prefix} Nederlandse rol`,
  );

  // The role can be edited (stack kept), moved and deleted.
  await page.getByRole('button', { name: `Edit ${prefix} Company` }).click();
  await expect(page.getByRole('checkbox', { name: 'TypeScript' })).toBeChecked();
  await page.getByRole('button', { name: 'Cancel' }).click();
  const company = page.getByRole('listitem').filter({ hasText: `${prefix} Company` });
  const roles = page.getByRole('list', { name: 'Roles' }).getByRole('listitem');
  // Where the role sits, read from the rendered list (waits until the list has settled).
  const position = async () => (await roles.allTextContents()).findIndex((text) => text.includes(`${prefix} Company`));
  await expect.poll(position).toBeGreaterThan(0);
  const startAt = await position();
  await page.getByRole('button', { name: `Move ${prefix} Company up` }).click();
  await expect.poll(position).toBe(startAt - 1);
  await page.getByRole('button', { name: `Delete ${prefix} Company` }).click();
  await page.getByRole('button', { name: 'Delete role' }).click();
  await expect(company).toHaveCount(0);
});

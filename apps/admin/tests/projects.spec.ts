import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin, PNG } from './helpers';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];

test.afterAll(async () => {
  await cleanUp(users, prefix);
});

test('signed out, Projects redirects to the login screen', async ({ page }) => {
  await page.goto('/projects');
  await expect(page).toHaveURL(/\/login$/);
});

test('write a project with features and a gallery, reorder it, reload, and publish', async ({ page }) => {
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.waitForURL(/\/(overview|articles)$/);
  await page.goto('/projects');
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible();

  const slug = `${prefix}-fit-log`;
  const status = page.getByTestId('save-status');
  await page.getByRole('link', { name: 'New project' }).click();
  await expect(page).toHaveURL(/\/projects\/new$/);

  await page.getByLabel('Name', { exact: true }).fill(`${prefix} fit log`);
  await page.getByLabel('Tagline').fill('A workout logger.');
  await page.getByLabel('The idea').fill('Log sets without friction.');
  await expect(page.getByLabel('Slug')).toHaveValue(slug);
  await page.getByRole('button', { name: 'Add feature' }).click();
  await page.getByLabel('Feature 1 title').fill('Rest timer');
  await page.getByLabel('Feature 1 description').fill('Counts down between sets.');
  await page.getByLabel('Sort order').fill('3');
  await page.getByLabel('React', { exact: true }).check();
  await page.getByLabel('GitHub link').fill('http://not-https.example');
  await expect(page.getByText('Use a full https:// address.')).toBeVisible();
  await page.getByLabel('GitHub link').fill('https://github.com/example/fit-log');
  await expect(status).toContainText('Saved', { timeout: 15_000 });
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
  const editorUrl = page.url();

  await page.getByRole('tab', { name: /Nederlands/ }).click();
  await page.getByRole('button', { name: 'Copy from English' }).click();
  await page.getByLabel('Name', { exact: true }).fill(`${prefix} fit log nl`);
  await page.getByLabel('Name', { exact: true }).blur();
  await expect(status).toContainText('Saved', { timeout: 15_000 });

  await page.getByRole('tab', { name: /English/ }).click();
  const publish = page.getByRole('button', { name: 'Publish', exact: true });
  await expect(publish).toBeDisabled();
  await expect(page.getByTestId('checklist')).toContainText('Cover image set');

  await page.locator('#cover-file').setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG });
  await page.getByLabel('Alt text (English)', { exact: true }).fill('Cover of the app.');
  await page.locator('#gallery-file').setInputFiles([
    { name: 'one.png', mimeType: 'image/png', buffer: PNG },
    { name: 'two.png', mimeType: 'image/png', buffer: PNG },
  ]);
  const list = page.getByTestId('gallery-list');
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await page.getByLabel('Alt text (English) for image 1').fill('First screen');
  await page.getByLabel('Alt text (English) for image 2').fill('Second screen');
  await expect(status).toContainText('Saved', { timeout: 15_000 });

  const order = () => list.getByRole('listitem').evaluateAll((items) => items.map((i) => i.getAttribute('data-path')));
  const before = await order();
  await page.getByRole('button', { name: 'Move image 2 earlier' }).click();
  await expect.poll(order).toEqual([before[1], before[0]]);
  await expect(page.getByLabel('Alt text (English) for image 1')).toHaveValue('Second screen');
  await expect(status).toContainText('Saved', { timeout: 15_000 });
  const after = await order();

  await page.goto(editorUrl);
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(`${prefix} fit log`);
  await expect(page.getByLabel('Feature 1 title')).toHaveValue('Rest timer');
  await expect(page.getByLabel('Feature 1 description')).toHaveValue('Counts down between sets.');
  await expect(page.getByLabel('Sort order')).toHaveValue('3');
  await expect(page.getByLabel('React', { exact: true })).toBeChecked();
  await expect(page.getByLabel('GitHub link')).toHaveValue('https://github.com/example/fit-log');
  await expect(list.getByRole('listitem')).toHaveCount(2);
  expect(await order()).toEqual(after);
  await expect(page.getByLabel('Alt text (English) for image 1')).toHaveValue('Second screen');
  await page.getByRole('tab', { name: /Nederlands/ }).click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue(`${prefix} fit log nl`);
  await page.getByRole('tab', { name: /English/ }).click();

  await expect(publish).toBeEnabled({ timeout: 15_000 });
  await publish.click();
  await expect(page.getByRole('status').filter({ hasText: 'Published.' })).toBeVisible();

  await page.getByRole('link', { name: 'Projects' }).first().click();
  await expect(page.getByRole('link', { name: new RegExp(`${prefix} fit log`) }).first()).toBeVisible();
});

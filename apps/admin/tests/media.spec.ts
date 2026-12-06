import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin, PNG } from './helpers';
import { serviceClient } from './service';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];
const usedPath = `2026/12/${randomUUID()}.png`;

test.afterAll(async () => {
  await serviceClient().from('media').delete().eq('path', usedPath);
  await cleanUp(users, prefix);
});

test('upload, describe, copy and delete an unused image; a used one cannot be deleted', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const service = serviceClient();
  await service.from('media').insert({ path: usedPath, width: 1, height: 1, alt: {} });
  const { error } = await service
    .from('articles')
    .insert({ slug: `${prefix}-cover`, topic: 'ai', cover_path: usedPath });
  expect(error).toBeNull();

  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.getByRole('link', { name: 'Media' }).click();
  await expect(page.getByRole('heading', { name: 'Media', level: 1 })).toBeVisible();

  // The used image says where it is used and cannot be deleted.
  const used = page.getByTestId('media-item').filter({ hasText: usedPath });
  await expect(used.getByText('Used in')).toBeVisible();
  await expect(used.getByRole('link', { name: /Cover of/ })).toBeVisible();
  await expect(used.getByRole('button', { name: /^Delete/ })).toBeDisabled();

  // Upload a new one.
  const before = await page.getByTestId('media-item').count();
  await page.getByLabel('Upload images').setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByTestId('media-item')).toHaveCount(before + 1);
  const fresh = page.getByTestId('media-item').first();
  await expect(fresh.getByText('Not used anywhere')).toBeVisible();

  await fresh.getByLabel('Alt text (Italian)').fill('Un pixel di prova');
  await fresh.getByRole('button', { name: 'Save alt text' }).click();
  await expect(fresh.getByRole('status')).toHaveText('Alt text saved.');
  await page.reload();
  await expect(page.getByTestId('media-item').first().getByLabel('Alt text (Italian)')).toHaveValue(
    'Un pixel di prova',
  );

  const item = page.getByTestId('media-item').first();
  await item.getByRole('button', { name: 'Copy URL' }).click();
  await expect(item.getByRole('status')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/storage\/v1\/object\/public\/media\//);

  await page.getByRole('search').or(page.getByLabel('Search media')).first().fill('Un pixel');
  await expect(page.getByTestId('media-item')).toHaveCount(1);

  await item.getByRole('button', { name: /^Delete/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No images match this search.')).toBeVisible();
});

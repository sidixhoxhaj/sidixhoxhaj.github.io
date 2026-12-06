import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin } from './helpers';
import { serviceClient } from './service';

const slug = `e2e-skill-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];

test.afterAll(async () => {
  await serviceClient().from('skill_overrides').delete().eq('slug', slug);
  await cleanUp(users);
});

const manifest = `---\nname: ${slug}\ndescription: A test skill: it only exists in this test.\ntype: skill\ncategory: Testing\n---\n# ${slug}\n`;

test('lists skills from the repo and saves an override', async ({ page }) => {
  await page.route('https://api.github.com/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/repos/sidixhoxhaj/ai-lab') {
      await route.fulfill({ json: { default_branch: 'main' } });
    } else if (url.pathname.includes('/git/trees/')) {
      await route.fulfill({ json: { tree: [{ path: `skills/${slug}/SKILL.md`, type: 'blob' }] } });
    } else if (url.pathname.endsWith('/SKILL.md')) {
      await route.fulfill({ contentType: 'text/plain', body: manifest });
    } else {
      await route.fulfill({ status: 404, json: {} });
    }
  });

  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.getByRole('link', { name: 'AI skills' }).click();
  await expect(page.getByRole('heading', { name: 'AI skills', level: 1 })).toBeVisible();

  const row = page.getByTestId('skill-item').filter({ hasText: slug });
  await expect(row.getByText('A test skill: it only exists in this test.')).toBeVisible();
  await expect(row.getByLabel('Category')).toHaveValue('Testing');

  await row.getByLabel('Featured').check();
  await row.getByLabel('Sort order').fill('3');
  await row.getByLabel('Category').fill('Writing');
  await row.getByRole('button', { name: `Save ${slug}` }).click();
  await expect(row.getByRole('status')).toHaveText('Saved.');

  await page.getByRole('button', { name: 'Sync' }).click();
  await page.reload();
  const again = page.getByTestId('skill-item').filter({ hasText: slug });
  await expect(again.getByLabel('Featured')).toBeChecked();
  await expect(again.getByLabel('Sort order')).toHaveValue('3');
  await expect(again.getByLabel('Category')).toHaveValue('Writing');
});

test('shows an error when GitHub fails, and still lists saved overrides', async ({ page }) => {
  await serviceClient().from('skill_overrides').upsert({ slug, featured: true, sort_order: 1, category: 'Kept' });
  await page.route('https://api.github.com/**', (route) => route.fulfill({ status: 403, json: {} }));
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.getByRole('link', { name: 'AI skills' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'rate limit' })).toBeVisible();
  await expect(page.getByTestId('skill-item').filter({ hasText: slug })).toBeVisible();
});

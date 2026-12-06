import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin } from './helpers';
import { serviceClient } from './service';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];

test.afterAll(async () => {
  await cleanUp(users, prefix);
});

test('overview shows counts, unpublished changes and the empty deploy history', async ({ page }) => {
  const service = serviceClient();
  const { data: article, error } = await service
    .from('articles')
    .insert({ slug: `${prefix}-pending`, topic: 'ai', status: 'published' })
    .select('id')
    .single();
  expect(error).toBeNull();
  const { error: titleError } = await service
    .from('article_translations')
    .insert({ article_id: article?.id ?? '', locale: 'en', title: `${prefix} waiting`, summary: 's', body_md: 'b' });
  expect(titleError).toBeNull();
  await service.from('articles').insert({ slug: `${prefix}-draft`, topic: 'ai' });

  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { name: /^Good (morning|afternoon|evening), Sidi$/, level: 1 })).toBeVisible();

  const counts = page.getByRole('list', { name: 'Counts' }).or(page.getByLabel('Counts'));
  for (const label of ['Articles', 'Projects', 'AI skills', 'Last deploy']) {
    await expect(counts.getByText(label, { exact: true })).toBeVisible();
  }

  // A published-but-never-published item is an unpublished change; a plain draft is not.
  const pending = page.getByRole('region', { name: 'Unpublished changes' });
  await expect(pending.getByRole('link', { name: new RegExp(`${prefix} waiting`) })).toBeVisible();
  await expect(pending.getByText(`${prefix}-draft`)).toHaveCount(0);
  await pending.getByRole('link', { name: new RegExp(`${prefix} waiting`) }).click();
  await expect(page).toHaveURL(new RegExp(`/articles/${article?.id ?? ''}$`));

  await page.goto('/overview');
  await expect(page.getByRole('region', { name: 'Deploys' }).getByText(/No deploys yet/)).toBeVisible();
  await expect(page.getByRole('link', { name: /View on GitHub Actions/ })).toBeVisible();
});

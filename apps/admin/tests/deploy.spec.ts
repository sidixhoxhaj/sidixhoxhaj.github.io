import { randomUUID } from 'node:crypto';
import { cleanUp, createTestUser, type TestUser } from '@sx/db/testing';
import { expect, test, type Page } from '@playwright/test';
import { firstLogin } from './helpers';
import { serviceClient } from './service';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];

test.afterAll(async () => {
  await cleanUp(users, prefix);
});

interface MockDeploy {
  id: string;
  triggered_by: string | null;
  github_run_id: number | null;
  status: 'queued' | 'running' | 'success' | 'failed';
  created_at: string;
  finished_at: string | null;
  reason: string;
}

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
};

/**
 * Stands in for the two Edge Functions. `publish` records a running deploy; `deploy-status`
 * answers with the deploys and moves the running one to `outcome` on its first poll.
 */
async function mockDeployFunctions(page: Page, outcome: 'success' | 'failed', runId: number) {
  const deploys: MockDeploy[] = [];
  const started: unknown[] = [];
  await page.route('**/functions/v1/publish', async (route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    started.push(request.postDataJSON());
    const deploy: MockDeploy = {
      id: randomUUID(),
      triggered_by: null,
      github_run_id: runId,
      status: 'running',
      created_at: new Date().toISOString(),
      finished_at: null,
      reason: (request.postDataJSON() as { reason: string }).reason,
    };
    deploys.unshift(deploy);
    await route.fulfill({ headers: cors, json: { deploy } });
  });
  await page.route('**/functions/v1/deploy-status', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const snapshot = deploys.map((d) => ({ ...d }));
    for (const d of deploys) {
      if (d.status === 'running') Object.assign(d, { status: outcome, finished_at: new Date().toISOString() });
    }
    await route.fulfill({ headers: cors, json: { deploys: snapshot } });
  });
  return { started };
}

async function publishedArticle(title: string, status: 'published' | 'draft' = 'published') {
  const service = serviceClient();
  const { data, error } = await service
    .from('articles')
    .insert({
      slug: `${prefix}-${randomUUID().slice(0, 4)}`,
      topic: 'ai',
      status,
      last_published_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  expect(error).toBeNull();
  const { error: titleError } = await service
    .from('article_translations')
    .insert({ article_id: data?.id ?? '', locale: 'en', title, summary: 's', body_md: 'b' });
  expect(titleError).toBeNull();
}

test('a published article waits for a deploy; Publish changes runs it from running to live', async ({ page }) => {
  const title = `${prefix} waiting to deploy`;
  await publishedArticle(title);
  const { started } = await mockDeployFunctions(page, 'success', 4242);
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await expect(page).toHaveURL(/\/overview$/);

  const waiting = page.getByRole('region', { name: 'Waiting to deploy' });
  await expect(waiting.getByRole('link', { name: new RegExp(title) })).toBeVisible();
  const publish = waiting.getByRole('button', { name: /^Publish changes/ });
  await expect(publish).toBeEnabled();
  await publish.click();

  await expect(waiting.getByRole('status')).toContainText('Building and publishing');
  await expect(publish).toBeDisabled();
  expect(started).toEqual([{ reason: 'content' }]);

  // The next status poll (every 5 seconds) reports the run as finished.
  await expect(waiting.getByRole('status')).toContainText('The site is live', { timeout: 20_000 });
  await expect(publish).toBeEnabled();
  const history = page.getByRole('region', { name: 'Deploys' });
  const run = history.getByRole('link', { name: /View deploy from .* on GitHub Actions/ });
  await expect(run).toHaveAttribute('href', 'https://github.com/sidixhoxhaj/sidixhoxhaj.github.io/actions/runs/4242');
  await expect(history.getByText('success')).toBeVisible();
});

test('an article taken back to draft after being live waits for a deploy, to come off the site', async ({ page }) => {
  const title = `${prefix} taken offline`;
  await publishedArticle(title, 'draft');
  await mockDeployFunctions(page, 'success', 4343);
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  const waiting = page.getByRole('region', { name: 'Waiting to deploy' });
  await expect(waiting.getByText(`${title} (taken offline)`)).toBeVisible();
});

test('a failed deploy shows the error and a link to the log', async ({ page }) => {
  await publishedArticle(`${prefix} failing deploy`);
  await mockDeployFunctions(page, 'failed', 777);
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);

  const waiting = page.getByRole('region', { name: 'Waiting to deploy' });
  await waiting.getByRole('button', { name: 'Rebuild site' }).click();
  await expect(waiting.getByRole('status')).toContainText('Deploy failed', { timeout: 20_000 });
  await expect(waiting.getByRole('link', { name: /Open the log on GitHub/ })).toHaveAttribute(
    'href',
    'https://github.com/sidixhoxhaj/sidixhoxhaj.github.io/actions/runs/777',
  );
  const history = page.getByRole('region', { name: 'Deploys' });
  await expect(history.getByText('failed')).toBeVisible();
  await expect(history.getByRole('link', { name: /Log of the failed deploy/ })).toHaveAttribute('href', /runs\/777$/);
});

test('says so when a deploy is already running', async ({ page }) => {
  await publishedArticle(`${prefix} busy`);
  await page.route('**/functions/v1/publish', (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: cors })
      : route.fulfill({ status: 409, headers: cors, json: { error: 'A deploy is already running' } }),
  );
  await page.route('**/functions/v1/deploy-status', (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: cors })
      : route.fulfill({ headers: cors, json: { deploys: [] } }),
  );
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.getByRole('button', { name: 'Rebuild site' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'A deploy is already running' })).toBeVisible();
});

test('AI Lab: Publish to site starts a deploy for the skills', async ({ page }) => {
  await page.route('https://api.github.com/**', (route) => route.fulfill({ status: 403, json: {} }));
  const { started } = await mockDeployFunctions(page, 'success', 99);
  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.getByRole('link', { name: 'AI Lab' }).click();

  const button = page.getByRole('button', { name: 'Publish to site' });
  await button.click();
  await expect(page.getByRole('status').filter({ hasText: 'Building and publishing' })).toBeVisible();
  await expect(button).toBeDisabled();
  expect(started).toEqual([{ reason: 'skills' }]);
  await expect(page.getByRole('status').filter({ hasText: 'The site is live' })).toBeVisible({ timeout: 20_000 });
  await expect(button).toBeEnabled();
});

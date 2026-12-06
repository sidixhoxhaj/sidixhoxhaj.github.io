import { totp, type TestUser } from '@sx/db/testing';
import { expect, type Page } from '@playwright/test';

/** Password step, then set up two-factor login with the secret shown on screen. Returns the secret. */
export async function firstLogin(page: Page, user: TestUser): Promise<string> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  const secret = (await page.getByTestId('totp-secret').textContent()) ?? '';
  expect(secret).not.toBe('');
  await page.getByLabel('Code').fill(totp(secret.trim()));
  await page.getByRole('button', { name: 'Turn on two-factor login' }).click();
  return secret.trim();
}

/** A 1x1 PNG. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

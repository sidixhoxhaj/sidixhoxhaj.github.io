import { randomUUID } from 'node:crypto';
import { deflateSync, crc32 } from 'node:zlib';
import { MEDIA_BUCKET } from '@sx/db';
import { cleanUp, createTestUser, type TestUser } from '@sx/db/testing';
import { expect, test } from '@playwright/test';
import { firstLogin } from './helpers';
import { serviceClient } from './service';

const prefix = `e2e-${randomUUID().slice(0, 8)}`;
const users: TestUser[] = [];
const usedPath = `2026/12/${randomUUID()}.png`;
/** Odd widths that no other test uses, so the uploaded rows can be found again. */
const widths = [2000 + Math.floor(Math.random() * 450), 2500 + Math.floor(Math.random() * 450)] as const;

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, tail]);
}

/** A solid-colour PNG that is `width` pixels wide and 2 high. */
function png(width: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(2, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 0x80)]);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat([row, row]))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

test.afterAll(async () => {
  const service = serviceClient();
  const { data } = await service
    .from('media')
    .select('path')
    .in('width', [...widths]);
  const paths = (data ?? []).map((row) => row.path);
  if (paths.length > 0) {
    await service.storage.from(MEDIA_BUCKET).remove(paths);
    await service.from('media').delete().in('path', paths);
  }
  await service.from('media').delete().eq('path', usedPath);
  await cleanUp(users, prefix);
});

test('upload, switch views, describe, step through, copy and delete; a used image cannot be deleted', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const service = serviceClient();
  const { data: usedRow, error: usedError } = await service
    .from('media')
    .insert({ path: usedPath, width: 1, height: 1, alt: { en: `${prefix} used` } })
    .select('id')
    .single();
  expect(usedError).toBeNull();
  if (!usedRow) throw new Error('used media row missing');
  const { error } = await service
    .from('articles')
    .insert({ slug: `${prefix}-cover`, topic: 'ai', cover_path: usedPath });
  expect(error).toBeNull();

  const user = await createTestUser({ admin: true });
  users.push(user);
  await firstLogin(page, user);
  await page.getByRole('link', { name: 'Media' }).click();
  await expect(page.getByRole('heading', { name: 'Media Library', level: 1 })).toBeVisible();

  // Add new opens the upload panel; two files upload at once.
  await page.getByRole('button', { name: 'Add new' }).click();
  await expect(page.getByText('Drop files to upload')).toBeVisible();
  await page
    .getByLabel('Upload images')
    .setInputFiles(
      widths.map((width) => ({ name: `pixel-${String(width)}.png`, mimeType: 'image/png', buffer: png(width) })),
    );
  await expect(page.getByTestId('upload-queue').getByText('Uploaded')).toHaveCount(2);
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await page.getByRole('button', { name: 'Add new' }).click();

  const { data: rows } = await service
    .from('media')
    .select('id, path')
    .in('width', [...widths]);
  expect(rows).toHaveLength(2);
  const [first, second] = rows ?? [];
  if (!first || !second) throw new Error('uploads missing');
  const tile = (path: string) => page.locator(`[data-testid="media-item"][data-path="${path}"]`);

  // Grid and list view; the choice survives a reload.
  await expect(tile(first.path)).toBeVisible();
  await page.getByRole('button', { name: 'List view' }).click();
  await expect(page.getByTestId('media-table')).toBeVisible();
  await expect(tile(first.path)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Grid view' }).click();
  await expect(page.getByTestId('media-grid')).toBeVisible();

  // Details: alt text in English and Dutch is saved when leaving a field, and survives a reload.
  await tile(first.path).getByRole('button').click();
  const details = page.getByRole('dialog', { name: 'Attachment details' });
  await expect(details).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`item=${first.id}`));
  await expect(details.getByText('File type').locator('..')).toContainText('image/png');
  await expect(details.getByText('Dimensions').locator('..')).toContainText('by 2 pixels');
  await details.getByLabel('English').fill('A grey strip');
  await details.getByLabel('Nederlands').fill('Een grijze strook');
  await details.getByLabel('Deutsch').focus();
  await expect(details.getByTestId('save-status')).toContainText('Saved');
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Attachment details' })).toBeVisible();
  await expect(page.getByLabel('English')).toHaveValue('A grey strip');
  await expect(page.getByLabel('Nederlands')).toHaveValue('Een grijze strook');

  // Previous and next change the item; the arrow keys do the same.
  const title = details.getByText(/ of \d+$/);
  const before = await title.textContent();
  const next = details.getByRole('button', { name: 'Next item' });
  const forward = await next.isEnabled();
  await (forward ? next : details.getByRole('button', { name: 'Previous item' })).click();
  await expect(title).not.toHaveText(before ?? '');
  await page.keyboard.press(forward ? 'ArrowLeft' : 'ArrowRight');
  await expect(title).toHaveText(before ?? '');

  // Copy URL.
  await details.getByRole('button', { name: 'Copy URL to clipboard' }).click();
  await expect(details.getByText('Copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/storage\/v1\/object\/public\/media\//);
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();

  // A used image says where, and cannot be deleted.
  await page.goto(`/media?item=${usedRow.id}`);
  await expect(details.getByRole('link', { name: /Cover of/ })).toBeVisible();
  await expect(details.getByRole('button', { name: 'Delete permanently' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();

  // Search finds alt text; filters narrow the list.
  await page.getByLabel('Search media').fill('grijze');
  await expect(page.getByTestId('media-item')).toHaveCount(1);
  await page.getByLabel('Search media').fill('no-such-media-xyz');
  await expect(page.getByText('No media found.')).toBeVisible();
  await page.getByLabel('Search media').fill('');
  await page.getByLabel('Filter by usage').selectOption('used');
  await expect(tile(usedPath)).toBeVisible();
  await expect(tile(first.path)).toHaveCount(0);
  await page.getByLabel('Filter by usage').selectOption('all');

  // Delete the first upload from its details.
  await tile(first.path).getByRole('button').click();
  await details.getByRole('button', { name: 'Delete permanently' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete permanently' }).click();
  await expect(tile(first.path)).toHaveCount(0);
  // The dialog moves on to a neighbouring item; Escape closes it.
  await expect(details).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();

  // Bulk delete skips the file that is in use.
  await page.getByRole('button', { name: 'Bulk select' }).click();
  await tile(second.path).locator('label').click();
  await tile(usedPath).locator('label').click();
  await expect(page.getByText('2 selected. 1 in use and will be skipped.')).toBeVisible();
  await page.getByRole('button', { name: /^Delete permanently/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete permanently' }).click();
  await expect(tile(second.path)).toHaveCount(0);
  await expect(tile(usedPath)).toBeVisible();
});

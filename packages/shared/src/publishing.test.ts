import { describe, expect, it } from 'vitest';
import { hasUnpublishedChanges } from './publishing';

describe('hasUnpublishedChanges', () => {
  it('is false right after a publish', () => {
    const at = '2026-12-05T10:00:00.000Z';
    expect(hasUnpublishedChanges({ status: 'published', updated_at: at, last_published_at: at })).toBe(false);
  });

  it('is true when edited after the last publish', () => {
    expect(
      hasUnpublishedChanges({
        status: 'published',
        updated_at: '2026-12-05T10:05:00.000Z',
        last_published_at: '2026-12-05T10:00:00.000Z',
      }),
    ).toBe(true);
  });

  it('is true for an item marked published that never went live', () => {
    expect(
      hasUnpublishedChanges({ status: 'published', updated_at: '2026-12-05T10:00:00Z', last_published_at: null }),
    ).toBe(true);
  });

  it('is false for a draft that was never published', () => {
    expect(
      hasUnpublishedChanges({ status: 'draft', updated_at: '2026-12-05T10:00:00Z', last_published_at: null }),
    ).toBe(false);
  });
});

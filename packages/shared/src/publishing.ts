import type { PublishStatus } from './topics';

interface Publishable {
  status: PublishStatus;
  updated_at: string;
  last_published_at: string | null;
}

/**
 * An item has unpublished changes when it was never published, or was edited
 * after its last publish (updated_at > last_published_at).
 */
export function hasUnpublishedChanges(item: Publishable): boolean {
  if (item.last_published_at === null) return item.status === 'published';
  return Date.parse(item.updated_at) > Date.parse(item.last_published_at);
}

import { hasUnpublishedChanges } from '@sx/shared';
import { Badge } from './ui/badge';
import type { ArticleRow } from '../lib/articles';

/** Published, Draft, or Published with unpublished changes. */
export function ArticleStatus({
  article,
}: {
  article: Pick<ArticleRow, 'status' | 'updated_at' | 'last_published_at'>;
}) {
  if (article.status === 'draft') return <Badge>Draft</Badge>;
  if (hasUnpublishedChanges(article)) return <Badge tone="warning">Unpublished changes</Badge>;
  return <Badge tone="success">Published</Badge>;
}

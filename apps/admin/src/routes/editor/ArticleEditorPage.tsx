import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getArticle } from '../../lib/articles';
import { errorMessage } from '../../lib/utils';
import { ArticleEditor } from './ArticleEditor';

/**
 * /articles/new and /articles/:id. A new article gets its id on the first save; the URL then
 * changes to /articles/:id without remounting the editor (it keeps its state and undo history).
 */
export function ArticleEditorPage() {
  const { id = 'new' } = useParams();
  const navigate = useNavigate();
  const [created, setCreated] = useState<string>();
  const isNew = id === 'new' || id === created;

  const article = useQuery({
    queryKey: ['article', id],
    queryFn: () => getArticle(id),
    enabled: !isNew,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (!isNew && article.isPending) return <p className="text-sm text-ink-muted">Loading article…</p>;
  if (!isNew && article.error) {
    return (
      <div role="alert" className="flex flex-col gap-3">
        <h1 className="text-[26px] font-semibold">Article not found</h1>
        <p className="text-sm text-ink-muted">{errorMessage(article.error)}</p>
        <Link to="/articles" className="text-sm underline">
          Back to articles
        </Link>
      </div>
    );
  }

  return (
    <ArticleEditor
      key={isNew ? 'new' : id}
      initial={isNew ? null : (article.data ?? null)}
      onCreated={(newId) => {
        setCreated(newId);
        void navigate(`/articles/${newId}`, { replace: true });
      }}
    />
  );
}

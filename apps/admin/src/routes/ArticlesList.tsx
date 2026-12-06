import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { LOCALES, matchesQuery, TOPICS, type Topic } from '@sx/shared';
import { ExternalLink, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArticleStatus } from '../components/ArticleStatus';
import { ConfirmDialog } from '../components/ui/alert-dialog';
import { Button } from '../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Input, Select } from '../components/ui/input';
import { PageHeader } from '../components/ui/PageHeader';
import { env } from '../env';
import { deleteArticle, listArticles, type ArticleListItem } from '../lib/articles';
import { cn, errorMessage, formatUpdated } from '../lib/utils';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
] as const;
type TabId = (typeof TABS)[number]['id'];

export const TOPIC_LABELS: Record<Topic, string> = { ai: 'AI', frontend: 'Frontend', growth: 'Growth', ios: 'iOS' };

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, ArticleListItem>();

const columns = helper.columns([
  helper.accessor('title', {
    header: 'Title',
    cell: ({ row }) => (
      <Link to={`/articles/${row.original.id}`} className="flex flex-col gap-0.5 py-1 hover:underline">
        <span className="font-semibold text-ink">{row.original.title}</span>
        <span className="font-mono text-xs text-ink-subtle">/{row.original.slug}</span>
      </Link>
    ),
  }),
  helper.accessor('topic', { header: 'Topic', cell: ({ getValue }) => TOPIC_LABELS[getValue()] }),
  helper.accessor('languages', {
    header: 'Languages',
    cell: ({ getValue }) => {
      const written = getValue();
      return (
        <span
          className="flex gap-1"
          aria-label={`Written in ${written.map((l) => l.toUpperCase()).join(', ') || 'no language'}`}
        >
          {LOCALES.map((locale) => (
            <span
              key={locale}
              aria-hidden="true"
              className={cn(
                'rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                written.includes(locale) ? 'bg-ink text-bg' : 'bg-ink/[0.06] text-ink-subtle',
              )}
            >
              {locale.toUpperCase()}
            </span>
          ))}
        </span>
      );
    },
  }),
  helper.display({ id: 'status', header: 'Status', cell: ({ row }) => <ArticleStatus article={row.original} /> }),
  helper.accessor('updated_at', {
    header: 'Updated',
    cell: ({ getValue }) => <span className="whitespace-nowrap text-ink-muted">{formatUpdated(getValue())}</span>,
  }),
  helper.display({
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <RowActions article={row.original} />,
  }),
]);

function RowActions({ article }: { article: ArticleListItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteArticle(article.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['articles'] }),
  });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${article.title}`}>
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => void navigate(`/articles/${article.id}`)}>
            <Pencil aria-hidden="true" /> Edit
          </DropdownMenuItem>
          {article.last_published_at && (
            <DropdownMenuItem asChild>
              <a href={`${env.siteUrl}/writing/${article.slug}/`} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" /> View on site
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-[#b42318]"
            onSelect={() => {
              setConfirming(true);
            }}
          >
            <Trash2 aria-hidden="true" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this article?"
        description={
          <>
            “{article.title}” and all its languages are deleted for good.
            {article.status === 'published' && ' It disappears from the site on the next deploy.'}
            {remove.error && <span className="mt-2 block text-[#b42318]">{errorMessage(remove.error)}</span>}
          </>
        }
        confirmLabel="Delete"
        danger
        onConfirm={() => {
          remove.mutate();
        }}
      />
    </>
  );
}

export function ArticlesListPage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('status'))?.id ?? 'all') satisfies TabId;
  const topic = TOPICS.find((t) => t === params.get('topic'));
  const [query, setQuery] = useState('');
  const articles = useQuery({ queryKey: ['articles'], queryFn: listArticles });

  const counts = useMemo(() => {
    const all = articles.data ?? [];
    return {
      all: all.length,
      published: all.filter((a) => a.status === 'published').length,
      draft: all.filter((a) => a.status === 'draft').length,
    };
  }, [articles.data]);

  const rows = useMemo(
    () =>
      (articles.data ?? []).filter(
        (a) =>
          (tab === 'all' || a.status === tab) &&
          (!topic || a.topic === topic) &&
          matchesQuery([a.title, a.slug].join(' '), query),
      ),
    [articles.data, tab, topic, query],
  );

  const table = useTable({ features, columns, data: rows });

  const setParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Articles"
        subtitle="Write in English, Dutch, German and Italian. Changes go live when you publish."
        actions={
          <Button asChild>
            <Link to="/articles/new">
              <Plus aria-hidden="true" /> New article
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by status" className="flex gap-1 rounded-button bg-ink/[0.05] p-1">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => {
                setParam('status', id === 'all' ? undefined : id);
              }}
              className={cn(
                'flex h-9 cursor-pointer items-center gap-1.5 rounded-[5px] px-3 text-sm font-medium',
                tab === id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
              )}
            >
              {label} <span className="text-xs text-ink-subtle">{counts[id]}</span>
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
            />
            <Input
              type="search"
              aria-label="Search articles"
              placeholder="Search title or slug"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              className="w-60 pl-9"
            />
          </div>
          <Select
            aria-label="Topic"
            value={topic ?? ''}
            onChange={(event) => {
              setParam('topic', event.target.value || undefined);
            }}
            className="w-40"
          >
            <option value="">All topics</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {TOPIC_LABELS[t]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-card border border-card-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-card-border text-xs font-semibold uppercase tracking-[0.04em] text-ink-subtle">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th key={header.id} scope="col" className="px-4 py-3 font-semibold">
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-card-border last:border-0 hover:bg-ink/[0.02]">
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn('px-4 py-2.5 align-middle', cell.column.id === 'actions' && 'w-12 text-right')}
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {articles.isPending && <p className="px-4 py-8 text-center text-sm text-ink-muted">Loading articles…</p>}
        {articles.error && (
          <p role="alert" className="px-4 py-8 text-center text-sm text-[#b42318]">
            Could not load articles: {errorMessage(articles.error)}
          </p>
        )}
        {articles.data && rows.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-ink-muted">
            {counts.all === 0 ? 'No articles yet. Start with “New article”.' : 'No articles match these filters.'}
          </p>
        )}
      </div>
    </div>
  );
}

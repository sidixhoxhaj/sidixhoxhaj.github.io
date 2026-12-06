import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { LOCALES, matchesQuery, PROJECT_KINDS } from '@sx/shared';
import { ExternalLink, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArticleStatus } from '../../components/ArticleStatus';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { Input, Select } from '../../components/ui/input';
import { PageHeader } from '../../components/ui/PageHeader';
import { env } from '../../env';
import { deleteProject, KIND_LABELS, listProjects, type ProjectListItem } from '../../lib/projects';
import { cn, errorMessage, formatUpdated } from '../../lib/utils';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Drafts' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, ProjectListItem>();

const columns = helper.columns([
  helper.accessor('name', {
    header: 'Name',
    cell: ({ row }) => (
      <Link to={`/projects/${row.original.id}`} className="flex flex-col gap-0.5 py-1 hover:underline">
        <span className="font-semibold text-ink">{row.original.name}</span>
        <span className="font-mono text-xs text-ink-subtle">/{row.original.slug}</span>
      </Link>
    ),
  }),
  helper.accessor('kind', { header: 'Kind', cell: ({ getValue }) => KIND_LABELS[getValue()] }),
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
    cell: ({ row }) => <RowActions project={row.original} />,
  }),
]);

function RowActions({ project }: { project: ProjectListItem }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: () => deleteProject(project.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${project.name}`}>
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => void navigate(`/projects/${project.id}`)}>
            <Pencil aria-hidden="true" /> Edit
          </DropdownMenuItem>
          {project.last_published_at && (
            <DropdownMenuItem asChild>
              <a href={`${env.siteUrl}/work/${project.slug}/`} target="_blank" rel="noreferrer">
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
        title="Delete this project?"
        description={
          <>
            “{project.name}” and all its languages are deleted for good.
            {project.status === 'published' && ' It disappears from the site on the next deploy.'}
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

export function ProjectsListPage() {
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get('status'))?.id ?? 'all') satisfies TabId;
  const kind = PROJECT_KINDS.find((k) => k === params.get('kind'));
  const [query, setQuery] = useState('');
  const projects = useQuery({ queryKey: ['projects'], queryFn: listProjects });

  const counts = useMemo(() => {
    const all = projects.data ?? [];
    return {
      all: all.length,
      published: all.filter((p) => p.status === 'published').length,
      draft: all.filter((p) => p.status === 'draft').length,
    };
  }, [projects.data]);

  const rows = useMemo(
    () =>
      (projects.data ?? []).filter(
        (p) =>
          (tab === 'all' || p.status === tab) &&
          (!kind || p.kind === kind) &&
          matchesQuery([p.name, p.slug].join(' '), query),
      ),
    [projects.data, tab, kind, query],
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
        title="Projects"
        subtitle="Write in English, Dutch, German and Italian. Changes go live when you publish."
        actions={
          <Button asChild>
            <Link to="/projects/new">
              <Plus aria-hidden="true" /> New project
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
              aria-label="Search projects"
              placeholder="Search name or slug"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              className="w-60 pl-9"
            />
          </div>
          <Select
            aria-label="Kind"
            value={kind ?? ''}
            onChange={(event) => {
              setParam('kind', event.target.value || undefined);
            }}
            className="w-40"
          >
            <option value="">All kinds</option>
            {PROJECT_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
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
        {projects.isPending && <p className="px-4 py-8 text-center text-sm text-ink-muted">Loading projects…</p>}
        {projects.error && (
          <p role="alert" className="px-4 py-8 text-center text-sm text-[#b42318]">
            Could not load projects: {errorMessage(projects.error)}
          </p>
        )}
        {projects.data && rows.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-ink-muted">
            {counts.all === 0 ? 'No projects yet. Start with “New project”.' : 'No projects match these filters.'}
          </p>
        )}
      </div>
    </div>
  );
}

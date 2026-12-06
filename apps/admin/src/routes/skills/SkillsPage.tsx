import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { matchesQuery, SKILL_TYPES, type SkillType } from '@sx/shared';
import { ExternalLink, RefreshCw, Rocket, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { DeployProgress } from '../../components/DeployProgress';
import { useDeploy } from '../../components/useDeploy';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input, Label } from '../../components/ui/input';
import { PageHeader } from '../../components/ui/PageHeader';
import {
  fetchRepoSkills,
  listOverrides,
  saveOverride,
  SKILLS_REPO,
  type RepoSkill,
  type SkillOverride,
} from '../../lib/skills';
import { cn, errorMessage } from '../../lib/utils';

const TYPE_LABELS: Record<SkillType, string> = { skill: 'Skill', agent: 'Agent', mcp: 'MCP server' };
/** Tab labels, as on the site's AI Lab filters. */
const TYPE_TABS: Record<SkillType, string> = { skill: 'Skills', agent: 'Agents', mcp: 'MCP servers' };

interface Entry {
  slug: string;
  /** Undefined when the item is saved as an override but no longer found in the repo. */
  repo: RepoSkill | undefined;
  override: SkillOverride | undefined;
}

function SkillRow({ entry }: { entry: Entry }) {
  const queryClient = useQueryClient();
  const { slug, repo, override } = entry;
  const [featured, setFeatured] = useState(override?.featured ?? false);
  const [sortOrder, setSortOrder] = useState(String(override?.sort_order ?? 0));
  const [category, setCategory] = useState(override?.category ?? repo?.category ?? '');
  const [status, setStatus] = useState<string>();
  const parsedOrder = Number(sortOrder);
  const orderValid = sortOrder.trim() !== '' && Number.isInteger(parsedOrder);

  const save = useMutation({
    mutationFn: () => saveOverride({ slug, featured, sort_order: parsedOrder, category }),
    onSuccess: () => {
      setStatus('Saved.');
      void queryClient.invalidateQueries({ queryKey: ['skill-overrides'] });
    },
    onError: (error) => {
      setStatus(errorMessage(error));
    },
  });

  return (
    <li className="flex flex-col gap-3 rounded-card border border-card-border bg-surface p-5" data-testid="skill-item">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">{slug}</h2>
        {repo ? <Badge>{TYPE_LABELS[repo.type]}</Badge> : <Badge tone="warning">Not in the repo</Badge>}
        {repo && (
          <a
            href={repo.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${slug} on GitHub`}
            className="inline-flex size-8 items-center justify-center text-ink-muted hover:text-ink"
          >
            <ExternalLink aria-hidden="true" className="size-4" />
          </a>
        )}
      </div>
      {repo && <p className="text-sm text-ink-muted">{repo.description}</p>}
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex min-h-11 items-center gap-2">
          <input
            id={`featured-${slug}`}
            type="checkbox"
            checked={featured}
            onChange={(event) => {
              setFeatured(event.target.checked);
              setStatus(undefined);
            }}
            className="size-5 cursor-pointer accent-[#111]"
          />
          <Label htmlFor={`featured-${slug}`}>
            Featured<span className="sr-only"> of {slug}</span>
          </Label>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`order-${slug}`}>
            Sort order<span className="sr-only"> of {slug}</span>
          </Label>
          <Input
            id={`order-${slug}`}
            type="number"
            step={1}
            value={sortOrder}
            onChange={(event) => {
              setSortOrder(event.target.value);
              setStatus(undefined);
            }}
            className="w-28"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`category-${slug}`}>
            Category<span className="sr-only"> of {slug}</span>
          </Label>
          <Input
            id={`category-${slug}`}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setStatus(undefined);
            }}
            className="w-56"
          />
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={!orderValid || save.isPending}
          aria-label={`Save ${slug}`}
          onClick={() => {
            save.mutate();
          }}
        >
          Save
        </Button>
      </div>
      <p role="status" className="min-h-4 text-[13px] text-ink-muted">
        {status}
      </p>
    </li>
  );
}

export function SkillsPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const type = SKILL_TYPES.find((t) => t === params.get('type'));
  const repo = useQuery({
    queryKey: ['skills-repo'],
    queryFn: fetchRepoSkills,
    staleTime: 10 * 60_000,
    retry: false,
  });
  const overrides = useQuery({ queryKey: ['skill-overrides'], queryFn: listOverrides });

  const entries = useMemo<Entry[]>(() => {
    const saved = new Map((overrides.data ?? []).map((o) => [o.slug, o]));
    const fromRepo = (repo.data ?? []).map((item) => ({ slug: item.slug, repo: item, override: saved.get(item.slug) }));
    const known = new Set(fromRepo.map((e) => e.slug));
    const orphans = (overrides.data ?? [])
      .filter((o) => !known.has(o.slug))
      .map((o) => ({ slug: o.slug, repo: undefined, override: o }));
    return [...fromRepo, ...orphans].filter((e) =>
      matchesQuery([e.slug, e.repo?.description ?? '', e.repo?.type ?? ''].join(' '), query),
    );
  }, [repo.data, overrides.data, query]);
  const counts = useMemo(() => {
    const byType = { all: entries.length, skill: 0, agent: 0, mcp: 0 };
    for (const e of entries) if (e.repo) byType[e.repo.type] += 1;
    return byType;
  }, [entries]);
  // Overrides whose item left the repo have no type; they show under All only.
  const shown = type ? entries.filter((e) => e.repo?.type === type) : entries;

  const loading = repo.isFetching;
  const deploy = useDeploy();
  const deploying = deploy.active !== undefined || deploy.start.isPending;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="AI Lab"
        subtitle={`Skills, agents and MCP servers from github.com/${SKILLS_REPO}. Here you choose what is featured, the order and the category.`}
        actions={
          <>
            <Button
              disabled={deploying}
              aria-describedby="skills-publish-note"
              onClick={() => {
                deploy.start.mutate('skills');
              }}
            >
              <Rocket aria-hidden="true" /> Publish to site
            </Button>
            <Button
              variant="outline"
              disabled={loading}
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: ['skills-repo'] });
              }}
            >
              <RefreshCw aria-hidden="true" className={loading ? 'animate-spin' : undefined} />{' '}
              {loading ? 'Syncing…' : 'Sync'}
            </Button>
          </>
        }
      />
      <div className="rounded-card border border-card-border bg-surface">
        <p id="skills-publish-note" className="px-5 py-3 text-[13px] text-ink-muted">
          {deploying
            ? 'A deploy is running. Wait for it to finish.'
            : 'Changes in the ai-lab repo and the settings below reach the site only when you publish them here.'}
        </p>
        {deploy.start.error && (
          <p role="alert" className="border-t border-card-border px-5 py-3 text-sm text-[#b42318]">
            Could not start the deploy: {errorMessage(deploy.start.error)}
          </p>
        )}
        {deploy.shown && (
          <div className="border-t border-card-border">
            <DeployProgress deploy={deploy.shown} />
          </div>
        )}
      </div>
      {repo.error && (
        <p role="alert" className="rounded-card border border-card-border bg-surface px-4 py-3 text-sm text-[#b42318]">
          Could not read the ai-lab repo: {errorMessage(repo.error)}
          {overrides.data && overrides.data.length > 0 && ' Saved overrides are still listed below.'}
        </p>
      )}
      {overrides.error && (
        <p role="alert" className="text-sm text-[#b42318]">
          Could not load saved overrides: {errorMessage(overrides.error)}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by type" className="flex gap-1 rounded-button bg-ink/[0.05] p-1">
          {([undefined, ...SKILL_TYPES] as const).map((t) => (
            <button
              key={t ?? 'all'}
              type="button"
              aria-pressed={type === t}
              onClick={() => {
                const next = new URLSearchParams(params);
                if (t) next.set('type', t);
                else next.delete('type');
                setParams(next, { replace: true });
              }}
              className={cn(
                'flex h-9 cursor-pointer items-center gap-1.5 rounded-[5px] px-3 text-sm font-medium',
                type === t ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
              )}
            >
              {t ? TYPE_TABS[t] : 'All'} <span className="text-xs text-ink-subtle">{counts[t ?? 'all']}</span>
            </button>
          ))}
        </nav>
        <div className="relative w-full max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          />
          <Input
            type="search"
            aria-label="Search the AI Lab"
            placeholder="Search name or description"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            className="pl-9"
          />
        </div>
      </div>

      {(repo.isPending || overrides.isPending) && <p className="text-sm text-ink-muted">Loading the AI Lab…</p>}
      {!repo.isPending && !overrides.isPending && shown.length === 0 && !repo.error && (
        <p className="rounded-card border border-card-border bg-surface px-4 py-10 text-center text-sm text-ink-muted">
          {type ? `No ${TYPE_TABS[type].toLowerCase()} found.` : 'No skills, agents or MCP servers found.'}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {!overrides.isPending && shown.map((entry) => <SkillRow key={entry.slug} entry={entry} />)}
      </ul>
    </div>
  );
}

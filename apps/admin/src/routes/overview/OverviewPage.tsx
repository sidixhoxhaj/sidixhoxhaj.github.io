import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { PageHeader } from '../../components/ui/PageHeader';
import {
  ACTIONS_URL,
  deployRunUrl,
  loadOverview,
  type DeployRow,
  type OverviewData,
  type PendingItem,
} from '../../lib/overview';
import { errorMessage, formatUpdated } from '../../lib/utils';

const panel = 'rounded-card border border-card-border bg-surface';

function plural(count: number, one: string, many = `${one}s`): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

function StatCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={`${panel} flex flex-col gap-1 px-5 py-4`}>
      <dt className="text-[13px] text-ink-muted">{label}</dt>
      <dd className="text-[32px] font-semibold leading-tight tracking-[-0.02em]">{value}</dd>
      <dd className="text-[13px] text-ink-subtle">{note}</dd>
    </div>
  );
}

function lastDeployStat(deploy: DeployRow | undefined): { value: string; note: string } {
  if (!deploy) return { value: 'None yet', note: 'No deploy has run' };
  const labels: Record<DeployRow['status'], string> = {
    queued: 'Queued',
    running: 'Running',
    success: 'Succeeded',
    failed: 'Failed',
  };
  return { value: labels[deploy.status], note: formatUpdated(deploy.finished_at ?? deploy.created_at) };
}

const DEPLOY_TONE: Record<DeployRow['status'], 'neutral' | 'success' | 'warning'> = {
  queued: 'neutral',
  running: 'warning',
  success: 'success',
  failed: 'warning',
};

function PendingRow({ item }: { item: PendingItem }) {
  const kind = item.kind === 'article' ? 'Article' : 'Project';
  const meta = `${kind} · ${item.isNew ? 'Not on the site yet' : item.status === 'draft' ? 'Set back to draft' : 'Edited since last publish'} · ${formatUpdated(item.updatedAt)}`;
  return (
    <li className="border-b border-card-border last:border-0">
      <Link to={item.href} className="flex min-h-11 items-center justify-between gap-4 px-5 py-3 hover:bg-ink/[0.02]">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] font-semibold">{item.title}</span>
          <span className="text-[13px] text-ink-subtle">{meta}</span>
        </span>
        <Badge tone="warning">{item.isNew ? 'New' : 'Changed'}</Badge>
      </Link>
    </li>
  );
}

function DeployRowView({ deploy }: { deploy: DeployRow }) {
  const url = deployRunUrl(deploy);
  const when = formatUpdated(deploy.created_at);
  return (
    <li className="flex items-center justify-between gap-3 border-b border-card-border py-3 last:border-0">
      <span className="flex flex-col">
        <span className="text-sm font-semibold">{when}</span>
        <span className="text-[13px] text-ink-subtle">
          {deploy.finished_at ? `Finished ${formatUpdated(deploy.finished_at)}` : 'Not finished'}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <Badge tone={DEPLOY_TONE[deploy.status]}>{deploy.status}</Badge>
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-ink-muted hover:text-ink"
            aria-label={`View deploy from ${when} on GitHub Actions`}
          >
            Run <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        )}
      </span>
    </li>
  );
}

function Content({ data }: { data: OverviewData }) {
  const deploy = lastDeployStat(data.deploys[0]);
  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Counts">
        <StatCard
          label="Articles"
          value={String(data.articles.total)}
          note={`${String(data.articles.published)} published, ${plural(data.articles.drafts, 'draft')}`}
        />
        <StatCard
          label="Projects"
          value={String(data.projects.total)}
          note={`${String(data.projects.published)} published, ${plural(data.projects.drafts, 'draft')}`}
        />
        <StatCard
          label="AI skills"
          value={String(data.skills.overrides)}
          note={`${String(data.skills.featured)} featured, ${plural(data.skills.overrides, 'override')} saved`}
        />
        <StatCard label="Last deploy" value={deploy.value} note={deploy.note} />
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <section aria-labelledby="pending-title" className={panel}>
          <div className="flex items-center justify-between border-b border-card-border px-5 py-4">
            <h2 id="pending-title" className="text-base font-semibold">
              Unpublished changes
            </h2>
            <Link
              to="/articles"
              className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-ink-muted hover:text-ink"
            >
              All content <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          {data.pending.length === 0 ? (
            <p className="px-5 py-8 text-sm text-ink-muted">
              Everything is published. Nothing waits for the next deploy.
            </p>
          ) : (
            <ul>
              {data.pending.map((item) => (
                <PendingRow key={`${item.kind}-${item.id}`} item={item} />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="deploys-title" className={panel}>
          <div className="border-b border-card-border px-5 py-4">
            <h2 id="deploys-title" className="text-base font-semibold">
              Deploys
            </h2>
          </div>
          <div className="flex flex-col px-5 pb-2">
            {data.deploys.length === 0 ? (
              <p className="py-6 text-sm text-ink-muted">
                No deploys yet. Runs appear here once the site has been built from the admin.
              </p>
            ) : (
              <ul>
                {data.deploys.map((d) => (
                  <DeployRowView key={d.id} deploy={d} />
                ))}
              </ul>
            )}
            <a
              href={ACTIONS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1 self-start text-[13px] font-semibold text-ink hover:underline"
            >
              View on GitHub Actions <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          </div>
        </section>
      </div>
    </>
  );
}

/** "Good morning, Sidi", as in the design. */
function greeting(hour: number = new Date().getHours()): string {
  const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  return `Good ${part}, Sidi`;
}

export function OverviewPage() {
  const overview = useQuery({ queryKey: ['overview'], queryFn: loadOverview });
  const pending = overview.data?.pending.length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={greeting()}
        subtitle={
          pending === undefined
            ? 'Loading…'
            : pending === 0
              ? 'No unpublished changes.'
              : `${plural(pending, 'unpublished change')} waiting for the next deploy.`
        }
        actions={
          <Button variant="outline" asChild>
            <Link to="/articles/new">
              <Plus aria-hidden="true" /> New article
            </Link>
          </Button>
        }
      />
      {overview.isPending && <p className="text-sm text-ink-muted">Loading overview…</p>}
      {overview.error && (
        <p role="alert" className="text-sm text-[#b42318]">
          Could not load the overview: {errorMessage(overview.error)}
        </p>
      )}
      {overview.data && <Content data={overview.data} />}
    </div>
  );
}

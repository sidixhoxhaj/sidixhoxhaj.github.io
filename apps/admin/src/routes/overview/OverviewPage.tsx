import { useQuery } from '@tanstack/react-query';
import type { WaitingCandidate } from '@sx/shared';
import { ArrowRight, ArrowUpRight, Plus, RefreshCw, Rocket } from 'lucide-react';
import { Link } from 'react-router';
import { DeployProgress } from '../../components/DeployProgress';
import { useDeploy, type DeployState } from '../../components/useDeploy';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { PageHeader } from '../../components/ui/PageHeader';
import { ACTIONS_URL, deployRunUrl, loadWaiting, type DeployRow } from '../../lib/deploys';
import { loadOverview, type OverviewData, type PendingItem } from '../../lib/overview';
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

const DEPLOY_TONE: Record<DeployRow['status'], 'neutral' | 'success' | 'warning' | 'danger'> = {
  queued: 'neutral',
  running: 'warning',
  success: 'success',
  failed: 'danger',
};

const REASON_LABELS: Record<string, string> = { content: 'Content', skills: 'AI Lab', rebuild: 'Rebuild' };
const WAITING_KINDS: Record<WaitingCandidate['kind'], string> = {
  article: 'Article',
  project: 'Project',
  settings: 'Settings',
  experience: 'Experience',
  media: 'Media',
  skills: 'AI Lab',
};

function waitingHref(item: WaitingCandidate): string | undefined {
  if (item.kind === 'article') return `/articles/${item.id}`;
  if (item.kind === 'project') return `/projects/${item.id}`;
  // The other entries stand for a whole area and are plain rows.
  return undefined;
}

function WaitingRow({ item }: { item: WaitingCandidate }) {
  const href = waitingHref(item);
  const body = (
    <>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[15px] font-semibold">{item.label}</span>
        <span className="text-[13px] text-ink-subtle">
          {WAITING_KINDS[item.kind]}
          {item.changedAt ? ` · ${formatUpdated(item.changedAt)}` : ''}
        </span>
      </span>
      <Badge tone="warning">Waiting</Badge>
    </>
  );
  const row = 'flex min-h-11 items-center justify-between gap-4 px-5 py-3';
  return (
    <li className="border-b border-card-border last:border-0">
      {href ? (
        <Link to={href} className={`${row} hover:bg-ink/[0.02]`}>
          {body}
        </Link>
      ) : (
        <div className={row}>{body}</div>
      )}
    </li>
  );
}

function PublishPanel({ deploy }: { deploy: DeployState }) {
  const waiting = useQuery({ queryKey: ['waiting'], queryFn: loadWaiting });
  const items = waiting.data?.items ?? [];
  const busy = deploy.active !== undefined || deploy.start.isPending;
  const reason = busy
    ? 'A deploy is running. Wait for it to finish.'
    : waiting.data && items.length === 0
      ? 'Nothing is waiting to deploy.'
      : undefined;
  return (
    <section aria-labelledby="waiting-title" className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-card-border px-5 py-4">
        <div className="flex flex-col">
          <h2 id="waiting-title" className="text-base font-semibold">
            Waiting to deploy
          </h2>
          <p className="text-[13px] text-ink-subtle">
            Published since the last successful deploy. Publishing in an editor only marks it; this puts it on the site.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={() => {
              deploy.start.mutate('rebuild');
            }}
          >
            <RefreshCw aria-hidden="true" /> Rebuild site
          </Button>
          <Button
            className="min-h-11"
            disabled={busy || items.length === 0}
            aria-describedby={reason ? 'publish-reason' : undefined}
            onClick={() => {
              deploy.start.mutate('content');
            }}
          >
            <Rocket aria-hidden="true" /> Publish changes{items.length > 0 ? ` (${String(items.length)})` : ''}
          </Button>
        </div>
      </div>
      {reason && (
        <p id="publish-reason" className="border-b border-card-border px-5 py-2 text-[13px] text-ink-muted">
          {reason}
        </p>
      )}
      {deploy.start.error && (
        <p role="alert" className="border-b border-card-border px-5 py-3 text-sm text-[#b42318]">
          Could not start the deploy: {errorMessage(deploy.start.error)}
        </p>
      )}
      {deploy.status.error && (
        <p className="border-b border-card-border px-5 py-2 text-[13px] text-ink-muted">
          Could not check the deploy status: {errorMessage(deploy.status.error)}
        </p>
      )}
      {deploy.shown && <DeployProgress deploy={deploy.shown} />}
      {waiting.error ? (
        <p role="alert" className="px-5 py-6 text-sm text-[#b42318]">
          Could not read what is waiting: {errorMessage(waiting.error)}
        </p>
      ) : waiting.isPending ? (
        <p className="px-5 py-6 text-sm text-ink-muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="px-5 py-6 text-sm text-ink-muted">The site is up to date with everything published.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <WaitingRow key={`${item.kind}-${item.id}`} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}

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
          {REASON_LABELS[deploy.reason] ?? deploy.reason} ·{' '}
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
            aria-label={`${deploy.status === 'failed' ? 'Log of the failed deploy' : 'View deploy'} from ${when} on GitHub Actions`}
          >
            {deploy.status === 'failed' ? 'Log' : 'Run'} <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        )}
      </span>
    </li>
  );
}

function Content({ data, deploy: deployState }: { data: OverviewData; deploy: DeployState }) {
  const deploys = deployState.deploys;
  // The function brings open deploys up to date; until it answers, the rows read from the table.
  const history = deploys.length > 0 ? deploys : data.deploys;
  const deploy = lastDeployStat(history[0]);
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
          label="AI Lab"
          value={String(data.skills.overrides)}
          note={`${String(data.skills.featured)} featured, ${plural(data.skills.overrides, 'override')} saved`}
        />
        <StatCard label="Last deploy" value={deploy.value} note={deploy.note} />
      </dl>

      <PublishPanel deploy={deployState} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <section aria-labelledby="pending-title" className={panel}>
          <div className="flex items-center justify-between border-b border-card-border px-5 py-4">
            <div className="flex flex-col">
              <h2 id="pending-title" className="text-base font-semibold">
                Unpublished changes
              </h2>
              <p className="text-[13px] text-ink-subtle">Edited after publishing: publish them in their editor.</p>
            </div>
            <Link
              to="/articles"
              className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-ink-muted hover:text-ink"
            >
              All content <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
          {data.pending.length === 0 ? (
            <p className="px-5 py-8 text-sm text-ink-muted">Everything is published. No edits wait to be published.</p>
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
            {history.length === 0 ? (
              <p className="py-6 text-sm text-ink-muted">
                No deploys yet. Runs appear here once the site has been built from the admin.
              </p>
            ) : (
              <ul>
                {history.map((d) => (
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
  const deploy = useDeploy();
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
              : `${plural(pending, 'unpublished change')} to publish in an editor.`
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
      {overview.data && <Content data={overview.data} deploy={deploy} />}
    </div>
  );
}

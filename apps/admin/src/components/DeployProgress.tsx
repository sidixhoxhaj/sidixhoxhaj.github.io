import { ArrowUpRight, Check } from 'lucide-react';
import { deployRunUrl, type DeployRow } from '../lib/deploys';
import { cn, formatUpdated } from '../lib/utils';

const STEPS = ['Queued', 'Running', 'Live'] as const;

function currentStep(status: DeployRow['status']): number {
  return status === 'queued' ? 0 : status === 'running' ? 1 : 2;
}

function message(deploy: DeployRow): string {
  switch (deploy.status) {
    case 'queued':
      return 'Deploy queued. Waiting for GitHub to start it.';
    case 'running':
      return 'Building and publishing the site. This takes a few minutes.';
    case 'success':
      return `Deploy finished. The site is live${deploy.finished_at ? ` (${formatUpdated(deploy.finished_at)})` : ''}.`;
    case 'failed':
      return 'Deploy failed. The site was not changed.';
  }
}

/** Progress of one deploy (queued, running, live or failed), announced to screen readers. */
export function DeployProgress({ deploy }: { deploy: DeployRow }) {
  const url = deployRunUrl(deploy);
  const step = currentStep(deploy.status);
  const failed = deploy.status === 'failed';
  return (
    <div className="flex flex-col gap-2 px-5 py-4">
      <ol aria-hidden="true" className="flex items-center gap-2 text-[13px]">
        {STEPS.map((label, index) => {
          const done = index < step || (index === step && deploy.status === 'success');
          const current = index === step && !done;
          return (
            <li
              key={label}
              className={cn(
                'flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 font-medium',
                done && 'bg-[#e8f3d6] text-[#3d5c00]',
                current && !failed && 'bg-[#fdf0d5] text-[#7a4b00]',
                current && failed && 'bg-[#fde8e6] text-[#b42318]',
                !done && !current && 'bg-ink/[0.06] text-ink-subtle',
              )}
            >
              {done && <Check className="size-3.5" />}
              {current && failed ? 'Failed' : label}
            </li>
          );
        })}
      </ol>
      <p role="status" className={cn('text-sm', failed ? 'font-medium text-[#b42318]' : 'text-ink-muted')}>
        {message(deploy)}
      </p>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1 self-start text-[13px] font-semibold text-ink hover:underline"
        >
          {failed ? 'Open the log on GitHub' : 'Follow the run on GitHub'}{' '}
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      )}
    </div>
  );
}

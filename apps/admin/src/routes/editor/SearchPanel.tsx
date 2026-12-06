import { META_DESCRIPTION_MAX } from '@sx/shared';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Label, Textarea } from '../../components/ui/input';
import { cn } from '../../lib/utils';

interface SearchPanelProps {
  title: string;
  summary: string;
  meta: string;
  url: string;
  localeLabel: string;
  onMeta: (meta: string) => void;
}

/** Meta description of the current language and a search result preview. */
export function SearchPanel({ title, summary, meta, url, localeLabel, onMeta }: SearchPanelProps) {
  const tooLong = meta.length > META_DESCRIPTION_MAX;
  const description = meta || summary;
  return (
    <Panel aria-labelledby="search-title">
      <PanelTitle id="search-title">Search &amp; sharing</PanelTitle>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="meta-description">Meta description ({localeLabel})</Label>
          <span className={cn('font-mono text-xs', tooLong ? 'font-semibold text-[#b42318]' : 'text-ink-subtle')}>
            {meta.length}/{META_DESCRIPTION_MAX}
          </span>
        </div>
        <Textarea
          id="meta-description"
          rows={3}
          value={meta}
          aria-invalid={tooLong}
          onChange={(event) => {
            onMeta(event.target.value);
          }}
        />
        <FieldNote>Empty uses the summary.</FieldNote>
      </div>
      <div aria-label="Search result preview" role="figure" className="flex flex-col gap-0.5 rounded-card bg-bg p-3">
        <span className="truncate text-xs text-ink-subtle">{url}</span>
        <span className="line-clamp-1 text-[15px] font-medium text-[#1a0dab]">{title || 'Title'} · Sidi Xhoxhaj</span>
        <span className="line-clamp-2 text-[13px] leading-snug text-ink-muted">
          {description || 'The meta description appears here.'}
        </span>
      </div>
    </Panel>
  );
}

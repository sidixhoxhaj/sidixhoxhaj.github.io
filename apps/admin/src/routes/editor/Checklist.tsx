import type { ChecklistItem } from '@sx/shared';
import { Check, X } from 'lucide-react';
import { Panel, PanelTitle } from '../../components/ui/card';
import { cn } from '../../lib/utils';

/** The publish checklist; Publish stays disabled while an item fails. */
export function Checklist({ items }: { items: ChecklistItem[] }) {
  const failing = items.filter((item) => !item.ok).length;
  return (
    <Panel aria-labelledby="checklist-title">
      <div className="flex items-center justify-between gap-2">
        <PanelTitle id="checklist-title">Before publishing</PanelTitle>
        <span className={cn('text-xs font-semibold', failing ? 'text-[#7a4b00]' : 'text-[#3d5c00]')}>
          {failing ? `${String(failing)} to do` : 'Ready'}
        </span>
      </div>
      <ul className="flex flex-col gap-2.5" data-testid="checklist">
        {items.map((item) => (
          <li key={item.id} className="flex gap-2.5 text-sm" data-ok={item.ok}>
            <span
              className={cn(
                'mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full [&_svg]:size-3',
                item.ok ? 'bg-[#e8f3d6] text-[#3d5c00]' : 'bg-[#fde8e6] text-[#b42318]',
              )}
            >
              {item.ok ? <Check aria-hidden="true" strokeWidth={3} /> : <X aria-hidden="true" strokeWidth={3} />}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className={item.ok ? 'text-ink-muted' : 'text-ink'}>
                <span className="sr-only">{item.ok ? 'Done: ' : 'To do: '}</span>
                {item.label}
              </span>
              {item.detail && <span className="text-[13px] text-ink-subtle">{item.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

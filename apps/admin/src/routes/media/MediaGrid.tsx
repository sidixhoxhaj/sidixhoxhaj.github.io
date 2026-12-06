import { Check } from 'lucide-react';
import type { MediaItem } from '../../lib/mediaLibrary';
import { cn } from '../../lib/utils';
import { mediaLabel, MediaThumb } from './MediaThumb';

interface MediaGridProps {
  items: MediaItem[];
  bulk: boolean;
  selected: ReadonlySet<string>;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
}

const tile =
  'group relative block aspect-square w-full cursor-pointer overflow-hidden rounded-button border border-card-border bg-surface hover:ring-2 hover:ring-ink/40';

/** Square thumbnails only. Each tile opens the details, or toggles a checkbox in bulk mode. */
export function MediaGrid({ items, bulk, selected, onOpen, onToggle }: MediaGridProps) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3" data-testid="media-grid">
      {items.map((item) => {
        const label = mediaLabel(item);
        return (
          <li key={item.id} data-testid="media-item" data-path={item.path}>
            {bulk ? (
              <label className={cn(tile, 'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink')}>
                <input
                  type="checkbox"
                  className="peer sr-only"
                  aria-label={`Select ${label}`}
                  checked={selected.has(item.id)}
                  onChange={() => {
                    onToggle(item.id);
                  }}
                />
                <MediaThumb item={item} />
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 top-1.5 flex size-6 items-center justify-center rounded border-2 border-ink bg-surface text-bg peer-checked:bg-ink peer-checked:[&_svg]:opacity-100"
                >
                  <Check className="size-4 opacity-0" />
                </span>
                <span className="pointer-events-none absolute inset-0 hidden bg-ink/10 peer-checked:block" />
              </label>
            ) : (
              <button
                type="button"
                className={tile}
                aria-label={label}
                onClick={() => {
                  onOpen(item.id);
                }}
              >
                <MediaThumb item={item} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

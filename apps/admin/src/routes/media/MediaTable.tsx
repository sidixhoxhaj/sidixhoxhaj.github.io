import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { formatBytes, type MediaItem } from '../../lib/mediaLibrary';
import { cn } from '../../lib/utils';
import { mediaLabel, MediaThumb } from './MediaThumb';

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, MediaItem>();
const dateFormat = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });

interface MediaTableProps {
  items: MediaItem[];
  bulk: boolean;
  selected: ReadonlySet<string>;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
}

/** The list view: thumbnail, file, alt text, size, where it is used and the upload date. */
export function MediaTable({ items, bulk, selected, onOpen, onToggle }: MediaTableProps) {
  const columns = useMemo(
    () =>
      helper.columns([
        helper.display({
          id: 'select',
          header: () => <span className="sr-only">{bulk ? 'Select' : 'Preview'}</span>,
          cell: ({ row }) => {
            const item = row.original;
            return bulk ? (
              <input
                type="checkbox"
                aria-label={`Select ${mediaLabel(item)}`}
                checked={selected.has(item.id)}
                onChange={() => {
                  onToggle(item.id);
                }}
                className="size-5 cursor-pointer accent-ink"
              />
            ) : (
              <button
                type="button"
                aria-label={`Open ${mediaLabel(item)}`}
                onClick={() => {
                  onOpen(item.id);
                }}
                className="block size-12 cursor-pointer overflow-hidden rounded-button border border-card-border"
              >
                <MediaThumb item={item} />
              </button>
            );
          },
        }),
        helper.accessor('path', {
          header: 'File',
          cell: ({ row }) => (
            <button
              type="button"
              onClick={() => {
                onOpen(row.original.id);
              }}
              className="cursor-pointer whitespace-nowrap py-2 text-left font-mono text-xs font-medium hover:underline"
            >
              {row.original.path}
            </button>
          ),
        }),
        helper.display({
          id: 'alt',
          header: 'Alt text',
          cell: ({ row }) =>
            row.original.alt.en ? (
              <span className="line-clamp-2 max-w-64">{row.original.alt.en}</span>
            ) : (
              <span className="text-ink-subtle">None</span>
            ),
        }),
        helper.display({
          id: 'dimensions',
          header: 'Dimensions',
          cell: ({ row }) => {
            const { width, height, size } = row.original;
            return (
              <span className="whitespace-nowrap text-ink-muted">
                {width && height ? `${String(width)} × ${String(height)}` : '–'}
                {size !== null && <span className="block text-xs text-ink-subtle">{formatBytes(size)}</span>}
              </span>
            );
          },
        }),
        helper.display({
          id: 'usage',
          header: 'Used in',
          cell: ({ row }) =>
            row.original.usage.length === 0 ? (
              <span className="text-ink-subtle">Not used</span>
            ) : (
              <ul className="flex flex-col gap-0.5">
                {row.original.usage.map((usage) => (
                  <li key={`${usage.kind}-${usage.label}`}>
                    {usage.href ? (
                      <Link to={usage.href} className="underline underline-offset-2 hover:text-ink">
                        {usage.label}
                      </Link>
                    ) : (
                      usage.label
                    )}
                  </li>
                ))}
              </ul>
            ),
        }),
        helper.accessor('createdAt', {
          header: 'Date',
          cell: ({ getValue }) => (
            <span className="whitespace-nowrap text-ink-muted">{dateFormat.format(new Date(getValue()))}</span>
          ),
        }),
      ]),
    [bulk, selected, onOpen, onToggle],
  );

  const table = useTable({ features, columns, data: items });

  return (
    <div className="overflow-x-auto rounded-card border border-card-border bg-surface">
      <table className="w-full text-left text-sm" data-testid="media-table">
        <thead className="border-b border-card-border text-xs font-semibold uppercase tracking-[0.04em] text-ink-subtle">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className={cn('px-4 py-3 font-semibold', header.column.id === 'select' && 'w-20')}
                >
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              data-testid="media-item"
              data-path={row.original.path}
              onClick={(event) => {
                // Mouse convenience; the buttons in the row are the keyboard route.
                if (!bulk && !(event.target as HTMLElement).closest('a, button, input')) onOpen(row.original.id);
              }}
              className={cn('border-b border-card-border last:border-0 hover:bg-ink/[0.02]', !bulk && 'cursor-pointer')}
            >
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-4 py-2 align-middle">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

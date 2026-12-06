import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { matchesQuery } from '@sx/shared';
import { LayoutGrid, List, Plus, Search } from 'lucide-react';
import { useCallback, useId, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { Input, Select } from '../../components/ui/input';
import { PageHeader } from '../../components/ui/PageHeader';
import { deleteMedia, listMedia, monthKey, monthOptions, type UsageFilter } from '../../lib/mediaLibrary';
import { cn, errorMessage } from '../../lib/utils';
import { MediaDetails } from './MediaDetails';
import { MediaGrid } from './MediaGrid';
import { MediaTable } from './MediaTable';
import { DropOverlay, UploadPanel, UploadQueue } from './UploadPanel';
import { useUploads } from './useUploads';

type View = 'grid' | 'list';
const VIEW_KEY = 'sx-admin-media-view';

function storedView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

const FILTERS: { value: UsageFilter; label: string }[] = [
  { value: 'all', label: 'All media items' },
  { value: 'unused', label: 'Unattached' },
  { value: 'used', label: 'Attached' },
];

export function MediaPage() {
  const queryClient = useQueryClient();
  const panelId = useId();
  const [params, setParams] = useSearchParams();
  const media = useQuery({ queryKey: ['media'], queryFn: listMedia });

  const [view, setViewState] = useState<View>(storedView);
  const [panelOpen, setPanelOpen] = useState(false);
  const [usage, setUsage] = useState<UsageFilter>('all');
  const [month, setMonth] = useState('');
  const [query, setQuery] = useState('');
  const [bulk, setBulk] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['media'] });
  }, [queryClient]);
  const uploads = useUploads(refresh);

  const setView = (next: View) => {
    setViewState(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // The choice just is not remembered.
    }
  };

  const all = useMemo(() => media.data ?? [], [media.data]);
  const months = useMemo(() => monthOptions(all), [all]);
  const items = useMemo(
    () =>
      all.filter(
        (item) =>
          (usage === 'all' || (usage === 'used') === item.usage.length > 0) &&
          (!month || monthKey(item.createdAt) === month) &&
          matchesQuery([item.path, ...Object.values(item.alt)].join(' '), query),
      ),
    [all, usage, month, query],
  );
  const filtered = usage !== 'all' || month !== '' || query.trim() !== '';

  // Details dialog, kept in ?item= so a reload keeps it open.
  const openId = params.get('item');
  const openIndex = items.findIndex((item) => item.id === openId);
  const openItem = all.find((item) => item.id === openId);
  const openDetails = useCallback(
    (id: string | undefined, replace = false) => {
      const next = new URLSearchParams(params);
      if (id) next.set('item', id);
      else next.delete('item');
      setParams(next, { replace });
    },
    [params, setParams],
  );
  const step = (offset: number) => {
    const target = items[openIndex + offset];
    return target
      ? () => {
          openDetails(target.id, true);
        }
      : undefined;
  };

  const toggle = useCallback((id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const endBulk = () => {
    setBulk(false);
    setSelected(new Set());
  };

  const picked = items.filter((item) => selected.has(item.id));
  const deletable = picked.filter((item) => item.usage.length === 0);
  const skipped = picked.length - deletable.length;

  const bulkDelete = useMutation({
    mutationFn: async () => {
      for (const item of deletable) await deleteMedia(item);
    },
    onSuccess: endBulk,
    onSettled: refresh,
  });

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Media Library"
        actions={
          <Button
            variant="outline"
            aria-expanded={panelOpen}
            aria-controls={panelId}
            onClick={() => {
              setPanelOpen(!panelOpen);
            }}
          >
            <Plus aria-hidden="true" /> Add new
          </Button>
        }
      />
      <DropOverlay onFiles={uploads.add} />
      {panelOpen && <UploadPanel id={panelId} onFiles={uploads.add} />}
      <UploadQueue entries={uploads.entries} onClear={uploads.clear} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="View" className="flex gap-1 rounded-button bg-ink/[0.05] p-1">
            {(
              [
                { id: 'grid', label: 'Grid view', Icon: LayoutGrid },
                { id: 'list', label: 'List view', Icon: List },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                aria-label={label}
                onClick={() => {
                  setView(id);
                }}
                className={cn(
                  'flex size-9 cursor-pointer items-center justify-center rounded-[5px]',
                  view === id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink',
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
              </button>
            ))}
          </div>
          <Select
            aria-label="Filter by usage"
            value={usage}
            onChange={(event) => {
              setUsage(event.target.value as UsageFilter);
            }}
            className="h-11 w-44"
          >
            {FILTERS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by date"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
            }}
            className="h-11 w-44"
          >
            <option value="">All dates</option>
            {months.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          {bulk ? (
            <>
              <Button
                variant="danger"
                className="h-11"
                disabled={deletable.length === 0}
                onClick={() => {
                  setConfirmBulk(true);
                }}
              >
                Delete permanently{deletable.length > 0 && ` (${String(deletable.length)})`}
              </Button>
              <Button variant="outline" className="h-11" onClick={endBulk}>
                Cancel
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              className="h-11"
              onClick={() => {
                setBulk(true);
              }}
            >
              Bulk select
            </Button>
          )}
        </div>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle"
          />
          <Input
            type="search"
            aria-label="Search media"
            placeholder="Search path or alt text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
            className="h-11 w-64 pl-9"
          />
        </div>
      </div>

      {bulk && (
        <p role="status" className="text-[13px] text-ink-muted">
          {picked.length === 0
            ? 'Select the files to delete. Files that are in use cannot be deleted.'
            : `${String(picked.length)} selected.${skipped > 0 ? ` ${String(skipped)} in use and will be skipped.` : ''}`}
        </p>
      )}
      {bulkDelete.error && (
        <p role="alert" className="text-sm text-[#b42318]">
          Could not delete: {errorMessage(bulkDelete.error)}
        </p>
      )}

      {media.isPending && <p className="text-sm text-ink-muted">Loading media…</p>}
      {media.error && (
        <p role="alert" className="text-sm text-[#b42318]">
          Could not load media: {errorMessage(media.error)}
        </p>
      )}
      {media.data && items.length === 0 && (
        <p className="rounded-card border border-card-border bg-surface px-4 py-10 text-center text-sm text-ink-muted">
          {all.length === 0 ? 'No media yet. Use “Add new” to upload the first image.' : 'No media found.'}
        </p>
      )}
      {items.length > 0 && (
        <>
          <p className="text-[13px] text-ink-subtle">
            {filtered ? `${String(items.length)} of ${String(all.length)} items` : `${String(all.length)} items`}
          </p>
          {view === 'grid' ? (
            <MediaGrid items={items} bulk={bulk} selected={selected} onOpen={openDetails} onToggle={toggle} />
          ) : (
            <MediaTable items={items} bulk={bulk} selected={selected} onOpen={openDetails} onToggle={toggle} />
          )}
        </>
      )}

      {openItem && (
        <MediaDetails
          key={openItem.id}
          item={openItem}
          position={openIndex + 1}
          total={items.length}
          onPrevious={step(-1)}
          onNext={step(1)}
          onClose={() => {
            openDetails(undefined, true);
          }}
          onDeleted={() => {
            const neighbour = items[openIndex + 1] ?? items[openIndex - 1];
            openDetails(neighbour && neighbour.id !== openItem.id ? neighbour.id : undefined, true);
          }}
        />
      )}

      <ConfirmDialog
        open={confirmBulk}
        onOpenChange={setConfirmBulk}
        title={`Delete ${String(deletable.length)} ${deletable.length === 1 ? 'file' : 'files'} permanently?`}
        description={
          <>
            The files and their alt texts are deleted for good.
            {skipped > 0 &&
              ` ${String(skipped)} selected ${skipped === 1 ? 'file is' : 'files are'} in use and will be kept.`}
          </>
        }
        confirmLabel="Delete permanently"
        danger
        onConfirm={() => {
          bulkDelete.mutate();
        }}
      />
    </div>
  );
}

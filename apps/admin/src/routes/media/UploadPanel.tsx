import { MAX_IMAGE_BYTES } from '@sx/shared';
import { AlertCircle, CheckCircle2, Loader2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/button';
import { cn } from '../../lib/utils';
import type { UploadEntry } from './useUploads';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/svg+xml';

/** The "Drop files to upload" box that "Add new" opens. */
export function UploadPanel({ id, onFiles }: { id: string; onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <section
      id={id}
      aria-label="Upload new media"
      className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-rule bg-surface px-6 py-10 text-center"
    >
      <Upload aria-hidden="true" className="size-6 text-ink-subtle" />
      <p className="text-xl font-semibold tracking-[-0.01em]">Drop files to upload</p>
      <p className="text-sm text-ink-muted">or</p>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        aria-label="Upload images"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length > 0) onFiles(files);
        }}
      />
      <Button
        variant="outline"
        className="h-11"
        onClick={() => {
          input.current?.click();
        }}
      >
        Select files
      </Button>
      <p className="text-[13px] text-ink-subtle">
        Maximum file size: {String(MAX_IMAGE_BYTES / (1024 * 1024))} MB. JPEG, PNG, WebP, AVIF or SVG.
      </p>
    </section>
  );
}

/** One line per file of the current uploads: busy, done or the reason it failed. */
export function UploadQueue({ entries, onClear }: { entries: UploadEntry[]; onClear: () => void }) {
  if (entries.length === 0) return null;
  const busy = entries.some((entry) => entry.state === 'uploading');
  return (
    <section aria-label="Uploads" className="rounded-card border border-card-border bg-surface">
      <ul className="divide-y divide-card-border" data-testid="upload-queue">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-start gap-3 px-4 py-3 text-sm">
            {entry.state === 'uploading' && (
              <Loader2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 animate-spin text-ink-subtle" />
            )}
            {entry.state === 'done' && (
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#1a7f37]" />
            )}
            {entry.state === 'error' && (
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#b42318]" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{entry.name}</span>
              <span
                className={cn('block text-[13px]', entry.state === 'error' ? 'text-[#b42318]' : 'text-ink-subtle')}
                role={entry.state === 'error' ? 'alert' : 'status'}
              >
                {entry.state === 'uploading' && 'Uploading…'}
                {entry.state === 'done' && 'Uploaded'}
                {entry.state === 'error' && (entry.error ?? 'Upload failed.')}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {!busy && (
        <div className="flex justify-end border-t border-card-border px-4 py-2">
          <Button variant="ghost" size="sm" className="min-h-11" onClick={onClear}>
            Dismiss
          </Button>
        </div>
      )}
    </section>
  );
}

/** Full-page overlay while files are dragged over the window; dropping anywhere uploads them. */
export function DropOverlay({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setActive(true);
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setActive(false);
    };
    const over = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const drop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setActive(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) onFiles(files);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, [onFiles]);

  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-bg/90 p-6 backdrop-blur-sm"
    >
      <div className="flex h-full w-full items-center justify-center rounded-card border-2 border-dashed border-ink">
        <p className="text-2xl font-semibold tracking-[-0.02em]">Drop files to upload</p>
      </div>
    </div>
  );
}

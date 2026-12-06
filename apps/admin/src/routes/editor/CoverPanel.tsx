import { ImageUp, Trash2 } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { Button } from '../../components/ui/button';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label } from '../../components/ui/input';
import { uploadImage } from '../../lib/media';
import { mediaUrl } from '../../lib/supabase';
import { cn, errorMessage } from '../../lib/utils';

interface CoverPanelProps {
  path: string | null;
  alt: string;
  localeLabel: string;
  onPath: (path: string | null) => void;
  onAlt: (alt: string) => void;
}

/** Cover upload (click or drop) and its alt text in the current language. */
export function CoverPanel({ path, alt, localeLabel, onPath, onAlt }: CoverPanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [dragging, setDragging] = useState(false);

  const upload = (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    uploadImage(file)
      .then(onPath)
      .catch((uploadError: unknown) => {
        setError(errorMessage(uploadError));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    upload(event.dataTransfer.files[0]);
  };

  return (
    <Panel aria-labelledby="cover-title">
      <PanelTitle id="cover-title">Cover image</PanelTitle>
      {path ? (
        <div className="flex flex-col gap-2">
          <img
            src={mediaUrl(path)}
            alt={alt}
            className="aspect-[16/10] w-full rounded-card border border-card-border object-cover"
          />
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => {
              onPath(null);
            }}
          >
            <Trash2 aria-hidden="true" /> Remove cover
          </Button>
        </div>
      ) : (
        <label
          htmlFor="cover-file"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => {
            setDragging(false);
          }}
          onDrop={onDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-rule px-4 py-8 text-center text-sm text-ink-muted focus-within:border-ink hover:border-ink',
            dragging && 'border-ink bg-ink/[0.03]',
          )}
        >
          <ImageUp aria-hidden="true" className="size-6" />
          <span>{busy ? 'Uploading…' : 'Upload or drop an image'}</span>
          <span className="text-xs text-ink-subtle">JPEG, PNG, WebP, AVIF or SVG, up to 10 MB</span>
          <input
            id="cover-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              upload(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>
      )}
      {error && (
        <FieldNote tone="error" role="alert">
          {error}
        </FieldNote>
      )}
      {path && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cover-alt">Alt text ({localeLabel})</Label>
          <Input
            id="cover-alt"
            value={alt}
            onChange={(event) => {
              onAlt(event.target.value);
            }}
          />
          <FieldNote>Describe the image for people who cannot see it.</FieldNote>
        </div>
      )}
    </Panel>
  );
}

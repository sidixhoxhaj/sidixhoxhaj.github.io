import { ArrowDown, ArrowUp, GripVertical, ImageUp, Trash2 } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { uploadImage } from '../lib/media';
import { mediaUrl } from '../lib/supabase';
import { cn, errorMessage } from '../lib/utils';
import { Button } from './ui/button';
import { Panel, PanelTitle } from './ui/card';
import { FieldNote, Input, Label } from './ui/input';

interface GalleryPanelProps {
  paths: string[];
  /** Alt text of each image in the current language, by path. */
  alt: Record<string, string>;
  localeLabel: string;
  onPaths: (paths: string[]) => void;
  onAlt: (path: string, alt: string) => void;
}

/** Moves the item at `from` to position `to`. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return [...items];
  const next = [...items];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}

/**
 * Gallery images: upload several (click or drop), reorder by dragging the handle or with the
 * move buttons, remove, and edit the alt text in the current language.
 */
export function GalleryPanel({ paths, alt, localeLabel, onPaths, onAlt }: GalleryPanelProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [dropping, setDropping] = useState(false);
  const [dragFrom, setDragFrom] = useState<number>();
  const [dragOver, setDragOver] = useState<number>();

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    setError(undefined);
    const added: string[] = [];
    try {
      for (const file of files) added.push(await uploadImage(file));
    } catch (uploadError) {
      setError(errorMessage(uploadError));
    } finally {
      if (added.length > 0) onPaths([...paths, ...added]);
      setBusy(false);
    }
  };

  const onDropFiles = (event: DragEvent) => {
    event.preventDefault();
    setDropping(false);
    void upload(Array.from(event.dataTransfer.files));
  };

  const endDrag = () => {
    setDragFrom(undefined);
    setDragOver(undefined);
  };

  return (
    <Panel aria-labelledby="gallery-title">
      <PanelTitle id="gallery-title">Gallery</PanelTitle>
      {paths.length > 0 && (
        <ol className="flex flex-col gap-3" data-testid="gallery-list">
          {paths.map((path, index) => {
            const position = index + 1;
            return (
              <li
                key={path}
                data-path={path}
                onDragOver={(event) => {
                  if (dragFrom === undefined) return;
                  event.preventDefault();
                  setDragOver(index);
                }}
                onDrop={(event) => {
                  if (dragFrom === undefined) return;
                  event.preventDefault();
                  onPaths(moveItem(paths, dragFrom, index));
                  endDrag();
                }}
                className={cn(
                  'flex flex-col gap-2 rounded-card border border-card-border p-2.5',
                  dragFrom === index && 'opacity-50',
                  dragOver === index && dragFrom !== index && 'border-ink',
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    draggable
                    aria-hidden="true"
                    title="Drag to reorder"
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', path);
                      setDragFrom(index);
                    }}
                    onDragEnd={endDrag}
                    className="flex size-8 shrink-0 cursor-grab items-center justify-center rounded text-ink-subtle hover:bg-ink/5 active:cursor-grabbing"
                  >
                    <GripVertical className="size-4" />
                  </span>
                  <img
                    src={mediaUrl(path)}
                    alt=""
                    className="size-14 shrink-0 rounded border border-card-border object-cover"
                  />
                  <span className="flex-1 text-[13px] font-semibold">Image {position}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move image ${String(position)} earlier`}
                    disabled={index === 0}
                    onClick={() => {
                      onPaths(moveItem(paths, index, index - 1));
                    }}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Move image ${String(position)} later`}
                    disabled={index === paths.length - 1}
                    onClick={() => {
                      onPaths(moveItem(paths, index, index + 1));
                    }}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove image ${String(position)}`}
                    onClick={() => {
                      onPaths(paths.filter((p) => p !== path));
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`gallery-alt-${String(position)}`}>
                    Alt text ({localeLabel}) for image {position}
                  </Label>
                  <Input
                    id={`gallery-alt-${String(position)}`}
                    value={alt[path] ?? ''}
                    onChange={(event) => {
                      onAlt(path, event.target.value);
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <label
        htmlFor="gallery-file"
        onDragOver={(event) => {
          if (dragFrom !== undefined) return;
          event.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => {
          setDropping(false);
        }}
        onDrop={onDropFiles}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-rule px-4 py-6 text-center text-sm text-ink-muted focus-within:border-ink hover:border-ink',
          dropping && 'border-ink bg-ink/[0.03]',
        )}
      >
        <ImageUp aria-hidden="true" className="size-6" />
        <span>{busy ? 'Uploading…' : 'Upload or drop images'}</span>
        <span className="text-xs text-ink-subtle">JPEG, PNG, WebP, AVIF or SVG, up to 10 MB each</span>
        <input
          id="gallery-file"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            void upload(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
      </label>
      {error && (
        <FieldNote tone="error" role="alert">
          {error}
        </FieldNote>
      )}
      <FieldNote>Drag the handle or use the arrow buttons to change the order shown on the site.</FieldNote>
    </Panel>
  );
}

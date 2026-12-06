import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LOCALES, type Locale } from '@sx/shared';
import { ChevronLeft, ChevronRight, Copy, X } from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { SaveStatus, type SaveState } from '../../components/SaveStatus';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { FieldNote, Input, Label } from '../../components/ui/input';
import { deleteMedia, fileName, formatBytes, saveAlt, type MediaItem } from '../../lib/mediaLibrary';
import { mediaUrl } from '../../lib/supabase';
import { cn, errorMessage } from '../../lib/utils';

const LANGUAGE_LABELS: Record<Locale, string> = { en: 'English', nl: 'Nederlands', de: 'Deutsch', it: 'Italiano' };
const dateTime = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeStyle: 'short' });

interface MediaDetailsProps {
  item: MediaItem;
  position: number;
  total: number;
  onPrevious: (() => void) | undefined;
  onNext: (() => void) | undefined;
  onClose: () => void;
  onDeleted: () => void;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 text-[13px]">
      <dt className="w-24 shrink-0 text-ink-subtle">{label}</dt>
      <dd className="min-w-0 break-words font-medium text-ink">{children}</dd>
    </div>
  );
}

/** The large "attachment details" dialog: preview on the left, facts and alt text on the right. */
export function MediaDetails({ item, position, total, onPrevious, onNext, onClose, onDeleted }: MediaDetailsProps) {
  const queryClient = useQueryClient();
  const id = useId();
  const [alt, setAlt] = useState(item.alt);
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [confirming, setConfirming] = useState(false);
  const dirty = useRef(false);
  const url = mediaUrl(item.path);
  const used = item.usage.length > 0;

  const save = useMutation({
    mutationFn: (next: MediaItem['alt']) => saveAlt(item.id, next),
    onMutate: () => {
      if (!dirty.current) setSaveState({ kind: 'saving' });
    },
    onSuccess: () => {
      if (!dirty.current) setSaveState({ kind: 'saved', at: new Date().toISOString() });
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (error) => {
      setSaveState({ kind: 'error', message: errorMessage(error) });
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteMedia(item),
    onSuccess: () => {
      setConfirming(false);
      onDeleted();
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    },
  });

  const copyUrl = () => {
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopy('copied');
        setTimeout(() => {
          setCopy('idle');
        }, 2500);
      })
      .catch(() => {
        setCopy('failed');
      });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
    if (event.key === 'ArrowLeft' && onPrevious) {
      event.preventDefault();
      onPrevious();
    }
    if (event.key === 'ArrowRight' && onNext) {
      event.preventDefault();
      onNext();
    }
  };

  const arrow = 'size-11';
  return (
    <>
      <D.Root
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-black/60" />
          <D.Content
            onKeyDown={onKeyDown}
            data-testid="media-details"
            className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-card border border-card-border bg-surface shadow-xl md:inset-8"
          >
            <header className="flex items-center justify-between gap-2 border-b border-card-border py-1 pl-5 pr-1">
              <div className="flex min-w-0 flex-col">
                <D.Title className="text-base font-semibold">Attachment details</D.Title>
                <D.Description className="truncate text-[13px] text-ink-subtle">
                  {fileName(item.path)} · {String(position)} of {String(total)}
                </D.Description>
              </div>
              <div className="flex items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  className={arrow}
                  aria-label="Previous item"
                  disabled={!onPrevious}
                  onClick={onPrevious}
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={arrow}
                  aria-label="Next item"
                  disabled={!onNext}
                  onClick={onNext}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
                <D.Close asChild>
                  <Button variant="ghost" size="icon" className={arrow} aria-label="Close">
                    <X aria-hidden="true" />
                  </Button>
                </D.Close>
              </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
              <div className="flex min-h-48 flex-1 items-center justify-center bg-ink/[0.05] p-4 md:p-8">
                <img
                  src={url}
                  alt={item.alt.en ?? ''}
                  className="max-h-full max-w-full rounded-sm object-contain shadow-sm"
                />
              </div>

              <aside
                aria-label="Details"
                className="flex w-full shrink-0 flex-col gap-5 overflow-y-auto border-t border-card-border p-5 md:w-[380px] md:border-l md:border-t-0"
              >
                <dl className="flex flex-col gap-1.5">
                  <Row label="Uploaded on">{dateTime.format(new Date(item.createdAt))}</Row>
                  <Row label="File name">{fileName(item.path)}</Row>
                  <Row label="File type">{item.mimeType}</Row>
                  <Row label="File size">{item.size === null ? 'Unknown' : formatBytes(item.size)}</Row>
                  <Row label="Dimensions">
                    {item.width && item.height ? `${String(item.width)} by ${String(item.height)} pixels` : 'Unknown'}
                  </Row>
                </dl>

                <fieldset className="flex flex-col gap-3">
                  <legend className="mb-1 text-sm font-semibold">Alternative text</legend>
                  {LOCALES.map((locale) => (
                    <div key={locale} className="flex flex-col gap-1">
                      <Label htmlFor={`${id}-${locale}`}>{LANGUAGE_LABELS[locale]}</Label>
                      <Input
                        id={`${id}-${locale}`}
                        lang={locale}
                        value={alt[locale] ?? ''}
                        className="h-11"
                        onChange={(event) => {
                          setAlt({ ...alt, [locale]: event.target.value });
                          dirty.current = true;
                          setSaveState({ kind: 'dirty' });
                        }}
                        onBlur={() => {
                          if (!dirty.current) return;
                          dirty.current = false;
                          save.mutate(alt);
                        }}
                      />
                    </div>
                  ))}
                  <div className="flex flex-col gap-0.5">
                    <SaveStatus state={saveState} />
                    <FieldNote>Saved when you leave a field.</FieldNote>
                  </div>
                </fieldset>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`${id}-url`}>File URL</Label>
                  <Input
                    id={`${id}-url`}
                    readOnly
                    value={url}
                    className="h-11 font-mono text-xs"
                    onFocus={(event) => {
                      event.currentTarget.select();
                    }}
                  />
                  <div className="flex items-center gap-3">
                    <Button variant="outline" className="h-11" onClick={copyUrl}>
                      <Copy aria-hidden="true" /> Copy URL to clipboard
                    </Button>
                    <span role="status" className="text-[13px] font-semibold text-[#1a7f37]">
                      {copy === 'copied' && 'Copied'}
                      {copy === 'failed' && (
                        <span className="text-[#b42318]">Could not copy. Select the URL instead.</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3 className="text-sm font-semibold">Used in</h3>
                  {used ? (
                    <ul className="flex flex-col gap-1 text-[13px]">
                      {item.usage.map((usage) => (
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
                  ) : (
                    <p className="text-[13px] text-ink-muted">Not used anywhere.</p>
                  )}
                </div>

                <div className="mt-auto flex flex-col gap-2 border-t border-card-border pt-4 text-[13px]">
                  <div className="flex flex-wrap items-center gap-x-5">
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center font-medium underline underline-offset-2 hover:text-ink"
                    >
                      View media file
                    </a>
                    <button
                      type="button"
                      disabled={used}
                      aria-describedby={used ? `${id}-delete-note` : undefined}
                      onClick={() => {
                        setConfirming(true);
                      }}
                      className={cn(
                        'inline-flex min-h-11 items-center font-medium text-[#b42318] underline underline-offset-2',
                        used ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:text-[#912018]',
                      )}
                    >
                      Delete permanently
                    </button>
                  </div>
                  {used && (
                    <FieldNote id={`${id}-delete-note`}>
                      This file is in use. Remove it from the places above before deleting it.
                    </FieldNote>
                  )}
                </div>
              </aside>
            </div>
          </D.Content>
        </D.Portal>
      </D.Root>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this file permanently?"
        description={
          <>
            The file and its alt texts are deleted for good. This cannot be undone.
            {remove.error && <span className="mt-2 block text-[#b42318]">{errorMessage(remove.error)}</span>}
          </>
        }
        confirmLabel="Delete permanently"
        danger
        onConfirm={() => {
          remove.mutate();
        }}
      />
    </>
  );
}

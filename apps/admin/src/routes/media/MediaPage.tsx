import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LOCALES, matchesQuery, type Locale } from '@sx/shared';
import { Copy, Search, Trash2, Upload } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { FieldNote, Input, Label } from '../../components/ui/input';
import { PageHeader } from '../../components/ui/PageHeader';
import { deleteMedia, listMedia, saveAlt, type MediaItem } from '../../lib/mediaLibrary';
import { uploadImage } from '../../lib/media';
import { mediaUrl } from '../../lib/supabase';
import { errorMessage } from '../../lib/utils';

const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', nl: 'Dutch', de: 'German', it: 'Italian' };

function MediaCard({ item }: { item: MediaItem }) {
  const queryClient = useQueryClient();
  const id = useId();
  const [alt, setAlt] = useState(item.alt);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<string>();
  const used = item.usage.length > 0;
  const url = mediaUrl(item.path);
  const label = item.alt.en?.trim() ? item.alt.en.trim() : item.path;

  const save = useMutation({
    mutationFn: () => saveAlt(item.id, alt),
    onSuccess: () => {
      setStatus('Alt text saved.');
      void queryClient.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (error) => {
      setStatus(errorMessage(error));
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteMedia(item),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['media'] }),
  });

  const copy = () => {
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => {
          setCopied(false);
        }, 2500);
      })
      .catch((error: unknown) => {
        setStatus(`Could not copy: ${errorMessage(error)}`);
      });
  };

  return (
    <li className="flex flex-col gap-3 rounded-card border border-card-border bg-surface p-4" data-testid="media-item">
      <img
        src={url}
        alt={item.alt.en ?? ''}
        loading="lazy"
        className="aspect-[16/10] w-full rounded-button border border-card-border bg-ink/[0.03] object-contain"
      />
      <div className="flex flex-col gap-0.5">
        <p className="break-all font-mono text-xs text-ink-subtle">{item.path}</p>
        {item.width && item.height && (
          <p className="text-xs text-ink-subtle">
            {item.width} × {item.height}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold">Alt text</legend>
        {LOCALES.map((locale) => (
          <div key={locale} className="flex flex-col gap-1">
            <Label htmlFor={`${id}-${locale}`}>Alt text ({LANGUAGE_NAMES[locale]})</Label>
            <Input
              id={`${id}-${locale}`}
              value={alt[locale] ?? ''}
              onChange={(event) => {
                setAlt({ ...alt, [locale]: event.target.value });
                setStatus(undefined);
              }}
            />
          </div>
        ))}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            disabled={save.isPending}
            onClick={() => {
              save.mutate();
            }}
          >
            Save alt text
          </Button>
        </div>
      </fieldset>

      <div className="flex flex-col gap-1 text-[13px]">
        <p className="font-semibold">{used ? 'Used in' : 'Not used anywhere'}</p>
        {used && (
          <ul className="flex flex-col gap-0.5 text-ink-muted">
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
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" className="min-h-11" onClick={copy}>
          <Copy aria-hidden="true" /> Copy URL
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          disabled={used}
          title={used ? 'Remove it from where it is used first.' : undefined}
          aria-label={`Delete ${label}`}
          onClick={() => {
            setConfirming(true);
          }}
        >
          <Trash2 aria-hidden="true" /> Delete
        </Button>
      </div>
      <p role="status" className="min-h-4 text-[13px] text-ink-muted">
        {copied ? 'Copied' : status}
      </p>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this image?"
        description={
          <>
            The file and its alt texts are deleted for good.
            {remove.error && <span className="mt-2 block text-[#b42318]">{errorMessage(remove.error)}</span>}
          </>
        }
        confirmLabel="Delete"
        danger
        onConfirm={() => {
          remove.mutate();
        }}
      />
    </li>
  );
}

export function MediaPage() {
  const queryClient = useQueryClient();
  const media = useQuery({ queryKey: ['media'], queryFn: listMedia });
  const [query, setQuery] = useState('');
  const [uploadError, setUploadError] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await uploadImage(file);
    },
    onMutate: () => {
      setUploadError(undefined);
    },
    onError: (error) => {
      setUploadError(errorMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['media'] }),
  });

  const rows = useMemo(
    () => (media.data ?? []).filter((item) => matchesQuery([item.path, ...Object.values(item.alt)].join(' '), query)),
    [media.data, query],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Media"
        subtitle="Images for articles, projects and the site. JPEG, PNG, WebP, AVIF or SVG, up to 10 MB."
        actions={
          <>
            <input
              ref={fileInput}
              id="media-file"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
              aria-label="Upload images"
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = '';
                if (files.length > 0) upload.mutate(files);
              }}
            />
            <Button
              disabled={upload.isPending}
              onClick={() => {
                fileInput.current?.click();
              }}
            >
              <Upload aria-hidden="true" /> {upload.isPending ? 'Uploading…' : 'Upload'}
            </Button>
          </>
        }
      />
      {uploadError && (
        <FieldNote tone="error" role="alert">
          {uploadError}
        </FieldNote>
      )}

      <div className="relative max-w-sm">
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
          className="pl-9"
        />
      </div>

      {media.isPending && <p className="text-sm text-ink-muted">Loading media…</p>}
      {media.error && (
        <p role="alert" className="text-sm text-[#b42318]">
          Could not load media: {errorMessage(media.error)}
        </p>
      )}
      {media.data && rows.length === 0 && (
        <p className="rounded-card border border-card-border bg-surface px-4 py-10 text-center text-sm text-ink-muted">
          {media.data.length === 0
            ? 'No images yet. Use “Upload” to add the first one.'
            : 'No images match this search.'}
        </p>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {rows.map((item) => (
          <MediaCard key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

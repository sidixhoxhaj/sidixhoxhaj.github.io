import { LOCALE_NAMES, type Locale } from '@sx/shared';
import { ImageUp, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label } from '../../components/ui/input';
import { uploadImage } from '../../lib/media';
import type { SiteDraft } from '../../lib/settings';
import { mediaUrl } from '../../lib/supabase';
import { errorMessage } from '../../lib/utils';
import type { Update } from './types';

interface PhotoSectionProps {
  draft: SiteDraft;
  locale: Locale;
  update: Update;
}

/** Your photo (Home page, Career page and article bylines) and its description for each language. */
export function PhotoSection({ draft, locale, update }: PhotoSectionProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const path = draft.photoPath;

  const upload = (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(undefined);
    uploadImage(file)
      .then((uploaded) => {
        update((d) => ({ ...d, photoPath: uploaded, photoAlt: { en: '', nl: '', de: '', it: '' } }));
      })
      .catch((uploadError: unknown) => {
        setError(errorMessage(uploadError));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <Panel aria-labelledby="photo-title">
      <div className="flex flex-col gap-1">
        <PanelTitle id="photo-title">Photo</PanelTitle>
        <FieldNote>Shown beside the intro on the Home page and in article bylines.</FieldNote>
      </div>
      {path && (
        <div className="flex flex-wrap items-start gap-4">
          <img
            src={mediaUrl(path)}
            alt={draft.photoAlt[locale] || draft.photoAlt.en}
            className="size-32 rounded-card border border-card-border object-cover"
          />
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => {
              update((d) => ({ ...d, photoPath: null }));
            }}
          >
            <Trash2 aria-hidden="true" /> Remove photo
          </Button>
        </div>
      )}
      <div>
        <label
          htmlFor="photo-file"
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-button border border-rule bg-surface px-4 text-sm font-semibold hover:border-ink focus-within:border-ink"
        >
          <ImageUp aria-hidden="true" className="size-4" />
          {busy ? 'Uploading…' : path ? 'Replace photo' : 'Upload photo'}
          <input
            id="photo-file"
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
        <FieldNote className="mt-1.5">JPEG, PNG, WebP, AVIF or SVG, up to 10 MB.</FieldNote>
      </div>
      {error && (
        <FieldNote tone="error" role="alert">
          {error}
        </FieldNote>
      )}
      {path && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="photo-alt">Photo description ({LOCALE_NAMES[locale]})</Label>
          <Input
            id="photo-alt"
            disabled={busy}
            lang={locale}
            value={draft.photoAlt[locale]}
            onChange={(event) => {
              update((d) => ({ ...d, photoAlt: { ...d.photoAlt, [locale]: event.target.value } }));
            }}
          />
          <FieldNote>Describe the photo for people who cannot see it. Empty shows the English description.</FieldNote>
        </div>
      )}
    </Panel>
  );
}

import { mediaUrl } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import type { MediaItem } from '../../lib/mediaLibrary';

/** Name used for an item in labels: its English alt text, else the file path. */
export function mediaLabel(item: MediaItem): string {
  return item.alt.en?.trim() ? item.alt.en.trim() : item.path;
}

/** A square, decorative preview. SVGs are shown whole; photos fill the square. */
export function MediaThumb({ item, className }: { item: MediaItem; className?: string }) {
  const svg = item.mimeType === 'image/svg+xml';
  return (
    <img
      src={mediaUrl(item.path)}
      alt=""
      loading="lazy"
      decoding="async"
      className={cn('size-full bg-ink/[0.04]', svg ? 'object-contain p-2' : 'object-cover', className)}
    />
  );
}

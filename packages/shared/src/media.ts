/** Image types the media bucket accepts, with the file extension each is stored under. */
export const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
} as const;

export type ImageType = keyof typeof IMAGE_TYPES;

/** 10 MB, the same limit as the bucket. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function isImageType(type: string): type is ImageType {
  return type in IMAGE_TYPES;
}

/** Why a file cannot be uploaded, or undefined when it can. */
export function imageUploadError(file: { type: string; size: number }): string | undefined {
  if (!isImageType(file.type)) return 'Only JPEG, PNG, WebP, AVIF and SVG images can be uploaded.';
  if (file.size > MAX_IMAGE_BYTES) return 'Images can be at most 10 MB.';
  return undefined;
}

/** True when SVG markup could run code: script tags, event handlers or javascript: links. */
export function svgHasScript(svg: string): boolean {
  return /<script[\s>]|\son[a-z]+\s*=|javascript:|<foreignObject[\s>]/i.test(svg);
}

/** Where a new upload is stored in the bucket: {yyyy}/{mm}/{uuid}.{ext}. */
export function mediaPath(type: ImageType, uuid: string, date: Date = new Date()): string {
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}/${month}/${uuid}.${IMAGE_TYPES[type]}`;
}

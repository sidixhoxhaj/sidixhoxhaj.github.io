import { MEDIA_BUCKET } from '@sx/db';
import { imageUploadError, isImageType, mediaPath, svgHasScript } from '@sx/shared';
import { supabase } from './supabase';

/** Width and height of an image file, read in the browser. */
async function imageSize(file: File): Promise<{ width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { width: image.naturalWidth || 1, height: image.naturalHeight || 1 };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Uploads an image to the media bucket at {yyyy}/{mm}/{uuid}.{ext} and adds it to the media
 * index. Returns the bucket path. Throws with a readable message for files that are not allowed.
 */
export async function uploadImage(file: File, alt: Record<string, string> = {}): Promise<string> {
  const problem = imageUploadError(file);
  if (problem || !isImageType(file.type)) throw new Error(problem ?? 'Not an image.');
  if (file.type === 'image/svg+xml' && svgHasScript(await file.text())) {
    throw new Error('This SVG contains scripts, so it cannot be uploaded.');
  }
  const path = mediaPath(file.type, crypto.randomUUID());
  const size = await imageSize(file);
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { error: rowError } = await supabase.from('media').insert({ path, ...size, alt });
  if (rowError) {
    await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    throw rowError;
  }
  return path;
}

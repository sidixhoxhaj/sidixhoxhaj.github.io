import { createDbClient, MEDIA_BUCKET } from '@sx/db';
import { env } from '../env';

/** One client for the whole admin; the session is kept between page loads. */
export const supabase = createDbClient({
  url: env.supabaseUrl,
  anonKey: env.supabaseAnonKey,
  persistSession: true,
});

/** Public URL of a file in the media bucket. */
export function mediaUrl(path: string): string {
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

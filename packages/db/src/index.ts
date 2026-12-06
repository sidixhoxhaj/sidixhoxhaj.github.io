export { createDbClient, type DbClient, type DbClientOptions } from './client';
export type { Session, User } from '@supabase/supabase-js';
export type { Database, Tables, TablesInsert, TablesUpdate, Enums } from './database.types';

/** Name of the public storage bucket for images. */
export const MEDIA_BUCKET = 'media';

import { z } from 'zod';
import {
  localeSchema,
  mediaPathSchema,
  publishStatusSchema,
  slugSchema,
  timestampSchema,
  topicSchema,
  uuidSchema,
} from './common';

export const articleSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  topic: topicSchema,
  status: publishStatusSchema,
  featured: z.boolean(),
  cover_path: mediaPathSchema.nullable(),
  published_at: timestampSchema.nullable(),
  created_at: timestampSchema,
  updated_at: timestampSchema,
  last_published_at: timestampSchema.nullable(),
});

export const articleTranslationSchema = z.object({
  article_id: uuidSchema,
  locale: localeSchema,
  title: z.string(),
  summary: z.string(),
  body_md: z.string(),
  meta_description: z.string(),
  word_count: z.number().int().nonnegative(),
  reading_minutes: z.number().int().nonnegative(),
  updated_at: timestampSchema,
});

export type Article = z.infer<typeof articleSchema>;
export type ArticleTranslation = z.infer<typeof articleTranslationSchema>;

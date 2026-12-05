import { z } from 'zod';
import {
  localeSchema,
  mediaPathSchema,
  projectKindSchema,
  publishStatusSchema,
  slugSchema,
  timestampSchema,
  urlSchema,
  uuidSchema,
} from './common';

export const projectFeatureSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const projectSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  kind: projectKindSchema,
  sort_order: z.number().int(),
  stack: z.array(z.string()),
  app_store_url: urlSchema.nullable(),
  github_url: urlSchema.nullable(),
  live_url: urlSchema.nullable(),
  cover_path: mediaPathSchema.nullable(),
  gallery_paths: z.array(mediaPathSchema),
  status: publishStatusSchema,
  created_at: timestampSchema,
  updated_at: timestampSchema,
  last_published_at: timestampSchema.nullable(),
});

export const projectTranslationSchema = z.object({
  project_id: uuidSchema,
  locale: localeSchema,
  name: z.string(),
  tagline: z.string(),
  idea: z.string(),
  role: z.string(),
  next: z.string(),
  features: z.array(projectFeatureSchema),
  updated_at: timestampSchema,
});

export type ProjectFeature = z.infer<typeof projectFeatureSchema>;
export type Project = z.infer<typeof projectSchema>;
export type ProjectTranslation = z.infer<typeof projectTranslationSchema>;

import { z } from 'zod';
import { deployStatusSchema, localizedTextSchema, mediaPathSchema, timestampSchema, uuidSchema } from './common';

export const mediaSchema = z.object({
  id: uuidSchema,
  path: mediaPathSchema,
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  alt: localizedTextSchema,
  created_at: timestampSchema,
});

export const deploySchema = z.object({
  id: uuidSchema,
  triggered_by: uuidSchema.nullable(),
  github_run_id: z.number().int().nullable(),
  status: deployStatusSchema,
  created_at: timestampSchema,
  finished_at: timestampSchema.nullable(),
});

/** Paths without the locale prefix, e.g. /writing/old-slug/ */
export const redirectSchema = z.object({
  id: uuidSchema,
  from_path: z.string().regex(/^\/[a-z0-9/-]+\/$/),
  to_path: z.string().regex(/^\/[a-z0-9/-]+\/$/),
  created_at: timestampSchema,
});

export type Media = z.infer<typeof mediaSchema>;
export type Deploy = z.infer<typeof deploySchema>;
export type Redirect = z.infer<typeof redirectSchema>;

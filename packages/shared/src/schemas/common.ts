import { z } from 'zod';
import { LOCALES } from '../locales';
import { DEPLOY_STATUSES, PROJECT_KINDS, PUBLISH_STATUSES, TOPICS } from '../topics';
import { SLUG_PATTERN } from '../slug';

export const localeSchema = z.enum(LOCALES);
export const topicSchema = z.enum(TOPICS);
export const projectKindSchema = z.enum(PROJECT_KINDS);
export const publishStatusSchema = z.enum(PUBLISH_STATUSES);
export const deployStatusSchema = z.enum(DEPLOY_STATUSES);

export const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(SLUG_PATTERN, 'Use lowercase letters, numbers and single hyphens');

export const uuidSchema = z.uuid();
/** Timestamps as Postgres returns them through the API. */
export const timestampSchema = z.string().min(1);
export const dateSchema = z.iso.date();
export const urlSchema = z.url({ protocol: /^https?$/ });

/** A path inside the media bucket: {yyyy}/{mm}/{uuid}.{ext} */
export const mediaPathSchema = z
  .string()
  .regex(/^\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpe?g|png|webp|avif|svg)$/, 'Not a media bucket path');

/** Text per locale, e.g. alt text: { en: "…", nl: "…" } */
export const localizedTextSchema = z.partialRecord(localeSchema, z.string());

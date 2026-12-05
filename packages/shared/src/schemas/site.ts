import { z } from 'zod';
import {
  dateSchema,
  localeSchema,
  mediaPathSchema,
  slugSchema,
  timestampSchema,
  urlSchema,
  uuidSchema,
} from './common';

export const skillOverrideSchema = z.object({
  slug: slugSchema,
  featured: z.boolean(),
  sort_order: z.number().int(),
  category: z.string().nullable(),
  updated_at: timestampSchema,
});

export const experienceSchema = z.object({
  id: uuidSchema,
  company: z.string().min(1),
  start_date: dateSchema,
  end_date: dateSchema.nullable(),
  sort_order: z.number().int(),
  updated_at: timestampSchema,
});

export const experienceTranslationSchema = z.object({
  experience_id: uuidSchema,
  locale: localeSchema,
  role: z.string(),
  description: z.string(),
  updated_at: timestampSchema,
});

export const socialLinksSchema = z.object({
  linkedin: urlSchema.optional(),
  github: urlSchema.optional(),
  x: urlSchema.optional(),
});

export const searchVerificationSchema = z.object({
  google: z.string().optional(),
  bing: z.string().optional(),
});

export const siteSettingsSchema = z.object({
  id: z.literal(true),
  social_links: socialLinksSchema,
  allow_ai_crawlers: z.boolean(),
  search_verification: searchVerificationSchema,
  stack: z.array(z.string()),
  photo_path: mediaPathSchema.nullable(),
  updated_at: timestampSchema,
});

/** A "What I do" card on the About page. */
export const whatIDoItemSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const siteSettingsTranslationSchema = z.object({
  locale: localeSchema,
  intro_md: z.string(),
  now_items: z.array(z.string()),
  about_bio_md: z.string(),
  what_i_do: z.array(whatIDoItemSchema),
  ai_intro: z.string(),
  writing_intro: z.string(),
  work_intro: z.string(),
  updated_at: timestampSchema,
});

export type SkillOverride = z.infer<typeof skillOverrideSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type ExperienceTranslation = z.infer<typeof experienceTranslationSchema>;
export type SocialLinks = z.infer<typeof socialLinksSchema>;
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type WhatIDoItem = z.infer<typeof whatIDoItemSchema>;
export type SiteSettingsTranslation = z.infer<typeof siteSettingsTranslationSchema>;

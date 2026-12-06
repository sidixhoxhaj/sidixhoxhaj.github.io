import type { Tables } from '@sx/db';
import { LOCALES, TECH_KEYS, type Locale, type ProjectFeature, type ProjectKind } from '@sx/shared';
import { supabase } from './supabase';

export type ProjectRow = Tables<'projects'>;

export const KIND_LABELS: Record<ProjectKind, string> = {
  ios_app: 'iOS app',
  saas: 'SaaS',
  open_source: 'Open source',
  client: 'Client work',
};

/** Text of one language in the editor. */
export interface ProjectText {
  name: string;
  tagline: string;
  idea: string;
  role: string;
  next: string;
  features: ProjectFeature[];
}

export const EMPTY_PROJECT_TEXT: ProjectText = { name: '', tagline: '', idea: '', role: '', next: '', features: [] };

export type AltByPath = Record<string, Partial<Record<Locale, string>>>;

/** Everything the editor edits. */
export interface ProjectDraft {
  slug: string;
  kind: ProjectKind;
  sortOrder: number;
  stack: string[];
  appStoreUrl: string;
  githubUrl: string;
  liveUrl: string;
  coverPath: string | null;
  galleryPaths: string[];
  /** Alt text per language of the cover and gallery images (stored on their media rows), by path. */
  alt: AltByPath;
  text: Record<Locale, ProjectText>;
}

export interface ProjectListItem extends ProjectRow {
  name: string;
  /** Languages with a name. */
  languages: Locale[];
}

export interface LoadedProject {
  row: ProjectRow;
  draft: ProjectDraft;
}

function emptyText(): Record<Locale, ProjectText> {
  return {
    en: { ...EMPTY_PROJECT_TEXT, features: [] },
    nl: { ...EMPTY_PROJECT_TEXT, features: [] },
    de: { ...EMPTY_PROJECT_TEXT, features: [] },
    it: { ...EMPTY_PROJECT_TEXT, features: [] },
  };
}

export function emptyProjectDraft(): ProjectDraft {
  return {
    slug: '',
    kind: 'ios_app',
    sortOrder: 0,
    stack: [],
    appStoreUrl: '',
    githubUrl: '',
    liveUrl: '',
    coverPath: null,
    galleryPaths: [],
    alt: {},
    text: emptyText(),
  };
}

/** True for an empty value or an https:// address that parses. */
export function isHttpsUrlOrEmpty(value: string): boolean {
  if (value.trim() === '') return true;
  try {
    return new URL(value.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Stack keys in the order of the TECHS list. */
export function sortStack(keys: string[]): string[] {
  return TECH_KEYS.filter((key) => keys.includes(key));
}

export async function listProjects(): Promise<ProjectListItem[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*, project_translations(locale, name)')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data.map(({ project_translations: translations, ...row }) => ({
    ...row,
    name: (translations.find((t) => t.locale === 'en' && t.name) ?? translations.find((t) => t.name))?.name ?? row.slug,
    languages: LOCALES.filter((locale) => translations.some((t) => t.locale === locale && t.name.trim() !== '')),
  }));
}

function parseFeatures(value: unknown): ProjectFeature[] {
  if (!Array.isArray(value)) return [];
  return value.map((item: unknown) => {
    const feature = (typeof item === 'object' && item !== null ? item : {}) as Record<string, unknown>;
    return {
      title: typeof feature.title === 'string' ? feature.title : '',
      description: typeof feature.description === 'string' ? feature.description : '',
    };
  });
}

export async function getProject(id: string): Promise<LoadedProject> {
  const { data, error } = await supabase.from('projects').select('*, project_translations(*)').eq('id', id).single();
  if (error) throw error;
  const { project_translations: translations, ...row } = data;
  const text = emptyText();
  for (const t of translations) {
    text[t.locale] = {
      name: t.name,
      tagline: t.tagline,
      idea: t.idea,
      role: t.role,
      next: t.next,
      features: parseFeatures(t.features),
    };
  }
  const paths = [...(row.cover_path ? [row.cover_path] : []), ...row.gallery_paths];
  const alt: AltByPath = {};
  if (paths.length > 0) {
    const { data: media, error: mediaError } = await supabase.from('media').select('path, alt').in('path', paths);
    if (mediaError) throw mediaError;
    for (const m of media) alt[m.path] = m.alt as Partial<Record<Locale, string>>;
  }
  return {
    row,
    draft: {
      slug: row.slug,
      kind: row.kind,
      sortOrder: row.sort_order,
      stack: row.stack,
      appStoreUrl: row.app_store_url ?? '',
      githubUrl: row.github_url ?? '',
      liveUrl: row.live_url ?? '',
      coverPath: row.cover_path,
      galleryPaths: row.gallery_paths,
      alt,
      text,
    },
  };
}

export async function getProjectRow(id: string): Promise<ProjectRow> {
  const { data, error } = await supabase.from('projects').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

/** True when another project already uses this slug. */
export async function isProjectSlugTaken(slug: string, exceptId: string | undefined): Promise<boolean> {
  let query = supabase.from('projects').select('id').eq('slug', slug);
  if (exceptId) query = query.neq('id', exceptId);
  const { data, error } = await query.limit(1);
  if (error) throw error;
  return data.length > 0;
}

function isWritten(t: ProjectText): boolean {
  return [t.name, t.tagline, t.idea, t.role, t.next, ...t.features.flatMap((f) => [f.title, f.description])].some(
    (v) => v.trim() !== '',
  );
}

/**
 * Saves the draft: the project row, the alt text of its images, and one translation row per
 * written language (a language emptied in the editor is removed). Returns the saved row.
 */
export async function saveProject(id: string | undefined, draft: ProjectDraft): Promise<ProjectRow> {
  const base = {
    slug: draft.slug,
    kind: draft.kind,
    sort_order: Number.isFinite(draft.sortOrder) ? Math.trunc(draft.sortOrder) : 0,
    stack: sortStack(draft.stack),
    app_store_url: draft.appStoreUrl.trim() || null,
    github_url: draft.githubUrl.trim() || null,
    live_url: draft.liveUrl.trim() || null,
    cover_path: draft.coverPath,
    gallery_paths: draft.galleryPaths,
  };
  let projectId = id;
  if (projectId) {
    const { error } = await supabase.from('projects').update(base).eq('id', projectId);
    if (error) throw error;
  } else {
    const { data, error } = await supabase.from('projects').insert(base).select('id').single();
    if (error) throw error;
    projectId = data.id;
  }

  const paths = [...(draft.coverPath ? [draft.coverPath] : []), ...draft.galleryPaths];
  for (const path of paths) {
    const { error } = await supabase
      .from('media')
      .update({ alt: draft.alt[path] ?? {} })
      .eq('path', path);
    if (error) throw error;
  }

  const entries = LOCALES.map((locale) => ({ locale, text: draft.text[locale] }));
  const written = entries.filter((e) => isWritten(e.text));
  if (written.length > 0) {
    const rows = written.map(({ locale, text }) => ({
      project_id: projectId,
      locale,
      name: text.name,
      tagline: text.tagline,
      idea: text.idea,
      role: text.role,
      next: text.next,
      features: text.features.filter((f) => f.title.trim() !== '' || f.description.trim() !== ''),
    }));
    const { error } = await supabase.from('project_translations').upsert(rows);
    if (error) throw error;
  }
  const emptied = LOCALES.filter((locale) => !written.some((e) => e.locale === locale));
  if (emptied.length > 0) {
    const { error } = await supabase
      .from('project_translations')
      .delete()
      .eq('project_id', projectId)
      .in('locale', emptied);
    if (error) throw error;
  }
  return getProjectRow(projectId);
}

/** Turns database errors into something Sidi can act on. */
export function projectSaveErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  if (code === '23505') return 'Another project already uses this slug.';
  if (code === '42501') return 'Not allowed: your session is not an admin session. Log in again.';
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) return String(error.message);
  return 'Saving failed.';
}

export async function publishProject(id: string): Promise<void> {
  const { error } = await supabase.rpc('publish_project', { project_id: id });
  if (error) throw error;
}

/** Back to draft: the site drops it on the next deploy. */
export async function unpublishProject(id: string): Promise<void> {
  const { error } = await supabase.from('projects').update({ status: 'draft' }).eq('id', id);
  if (error) throw error;
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
}

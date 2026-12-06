import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  hasUnpublishedChanges,
  isValidSlug,
  LOCALE_NAMES,
  LOCALES,
  PROJECT_KINDS,
  projectChecklist,
  slugify,
  slugSchema,
  TECH_KEYS,
  TECHS,
  type Locale,
} from '@sx/shared';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { ArticleStatus } from '../../components/ArticleStatus';
import { GalleryPanel, moveItem } from '../../components/GalleryPanel';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label, Select, Textarea } from '../../components/ui/input';
import {
  emptyProjectDraft,
  getProjectRow,
  isHttpsUrlOrEmpty,
  isProjectSlugTaken,
  KIND_LABELS,
  projectSaveErrorMessage,
  publishProject,
  saveProject,
  unpublishProject,
  type LoadedProject,
  type ProjectDraft,
  type ProjectRow,
  type ProjectText,
} from '../../lib/projects';
import { cn, errorMessage, formatUpdated } from '../../lib/utils';
import { Checklist } from '../editor/Checklist';
import { CoverPanel } from '../editor/CoverPanel';
import { useDebounced } from '../editor/useDebounced';

/** Autosave this long after the last change. */
const AUTOSAVE_MS = 2500;

const formSchema = z.looseObject({ slug: slugSchema });

type SaveState =
  | { kind: 'idle' }
  | { kind: 'dirty' }
  | { kind: 'saving' }
  | { kind: 'saved'; at: string }
  | { kind: 'blocked'; message: string }
  | { kind: 'error'; message: string };

interface ProjectEditorProps {
  initial: LoadedProject | null;
  /** Called once when a new project is first saved. */
  onCreated: (id: string) => void;
}

const URL_FIELDS = [
  { key: 'appStoreUrl', label: 'App Store link' },
  { key: 'githubUrl', label: 'GitHub link' },
  { key: 'liveUrl', label: 'Live site link' },
] as const;

export function ProjectEditor({ initial, onCreated }: ProjectEditorProps) {
  const queryClient = useQueryClient();
  const form = useForm<ProjectDraft>({
    defaultValues: initial?.draft ?? emptyProjectDraft(),
    resolver: zodResolver(formSchema) as never,
    mode: 'onChange',
  });
  const { register, setValue, getValues, control } = form;
  const values = useWatch({ control }) as ProjectDraft;

  const [row, setRow] = useState<ProjectRow | null>(initial?.row ?? null);
  const [locale, setLocale] = useState<Locale>('en');
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  const [slugUnlocked, setSlugUnlocked] = useState(!initial?.row.last_published_at);
  const [confirmSlug, setConfirmSlug] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));

  // --- Autosave ---------------------------------------------------------------
  const idRef = useRef(initial?.row.id);
  const version = useRef(0);
  const savedVersion = useRef(0);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Saves when there are changes; resolves true when everything is saved. */
  const save = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) await inFlight.current;
    if (version.current === savedVersion.current && idRef.current) return true;
    const draft = getValues();
    if (!isValidSlug(draft.slug)) {
      setSaveState({
        kind: 'blocked',
        message: draft.slug ? 'Fix the slug to save.' : 'Add an English name to save.',
      });
      return false;
    }
    if (![draft.appStoreUrl, draft.githubUrl, draft.liveUrl].every(isHttpsUrlOrEmpty)) {
      setSaveState({ kind: 'blocked', message: 'Fix the links (https:// addresses) to save.' });
      return false;
    }
    const savingVersion = version.current;
    setSaveState({ kind: 'saving' });
    const run = saveProject(idRef.current, draft)
      .then((saved) => {
        savedVersion.current = savingVersion;
        setRow(saved);
        if (!idRef.current) {
          idRef.current = saved.id;
          onCreated(saved.id);
        }
        setSaveState(
          version.current === savingVersion ? { kind: 'saved', at: new Date().toISOString() } : { kind: 'dirty' },
        );
        void queryClient.invalidateQueries({ queryKey: ['projects'] });
        return true;
      })
      .catch((error: unknown) => {
        setSaveState({ kind: 'error', message: projectSaveErrorMessage(error) });
        return false;
      })
      .finally(() => {
        inFlight.current = null;
      });
    inFlight.current = run;
    return run;
  }, [getValues, onCreated, queryClient]);

  useEffect(() => {
    // Every change to the form schedules an autosave.
    return form.subscribe({
      formState: { values: true },
      callback: () => {
        version.current += 1;
        setSaveState({ kind: 'dirty' });
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void save(), AUTOSAVE_MS);
      },
    });
  }, [form, save]);

  // Save when leaving the window; warn before closing with unsaved changes.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void save();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (version.current !== savedVersion.current) event.preventDefault();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      clearTimeout(timer.current);
    };
  }, [save]);

  // Keep "Saved just now" fresh.
  const [, tick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      tick((n) => n + 1);
    }, 30_000);
    return () => {
      clearInterval(interval);
    };
  }, []);

  // --- Derived ----------------------------------------------------------------
  const text = values.text[locale];
  const debouncedSlug = useDebounced(values.slug, 400);
  const slugTaken = useQuery({
    queryKey: ['project-slug-taken', debouncedSlug, row?.id],
    queryFn: () => isProjectSlugTaken(debouncedSlug, row?.id),
    enabled: isValidSlug(debouncedSlug),
  });

  const imagePaths = useMemo(
    () => [...(values.coverPath ? [values.coverPath] : []), ...values.galleryPaths],
    [values.coverPath, values.galleryPaths],
  );
  const checklist = useMemo(
    () =>
      projectChecklist({
        slug: values.slug,
        slugTaken: slugTaken.data === true,
        coverPath: values.coverPath,
        images: imagePaths.map((path) => ({ path, alt: values.alt[path]?.en ?? '' })),
        translations: LOCALES.map((l) => ({ locale: l, ...values.text[l] })),
      }),
    [values, slugTaken.data, imagePaths],
  );
  const ready = checklist.every((item) => item.ok);
  const isWritten = (l: Locale) => values.text[l].name.trim() !== '';
  const isEmpty = (t: ProjectText) =>
    [t.name, t.tagline, t.idea, t.role, t.next].every((v) => v.trim() === '') && t.features.length === 0;
  const showCopyBanner = locale !== 'en' && !isEmpty(values.text.en) && isEmpty(text);
  const urlError = (value: string) => !isHttpsUrlOrEmpty(value);

  const isPublished = row?.status === 'published';
  const pendingChanges = row ? hasUnpublishedChanges(row) || saveState.kind === 'dirty' : true;

  // --- Actions ----------------------------------------------------------------
  const setText = (patch: Partial<ProjectText>) => {
    setValue(`text.${locale}`, { ...getValues(`text.${locale}`), ...patch }, { shouldDirty: true });
  };

  const onName = (name: string) => {
    setText({ name });
    if (locale === 'en' && !slugTouched && !row?.last_published_at) {
      setValue('slug', slugify(name), { shouldDirty: true, shouldValidate: true });
    }
  };

  const copyFromEnglish = () => {
    const en = getValues('text.en');
    setValue(`text.${locale}`, { ...en, features: en.features.map((f) => ({ ...f })) }, { shouldDirty: true });
  };

  const setFeature = (index: number, patch: Partial<ProjectText['features'][number]>) => {
    setText({ features: text.features.map((f, i) => (i === index ? { ...f, ...patch } : f)) });
  };

  const setAlt = (path: string, alt: string) => {
    const current = getValues('alt');
    setValue('alt', { ...current, [path]: { ...current[path], [locale]: alt } }, { shouldDirty: true });
  };

  const toggleTech = (key: string, on: boolean) => {
    const stack = getValues('stack');
    setValue('stack', on ? [...stack, key] : stack.filter((k) => k !== key), { shouldDirty: true });
  };

  const publish = async () => {
    setNotice(undefined);
    setPublishing(true);
    try {
      if (!(await save()) || !idRef.current) return;
      await publishProject(idRef.current);
      setRow(await getProjectRow(idRef.current));
      savedVersion.current = version.current;
      setSaveState({ kind: 'saved', at: new Date().toISOString() });
      setNotice('Published. It goes live with Publish changes on the Overview.');
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    } catch (error) {
      setNotice(`Publishing failed: ${errorMessage(error)}`);
    } finally {
      setPublishing(false);
    }
  };

  const unpublish = async () => {
    if (!idRef.current) return;
    try {
      await unpublishProject(idRef.current);
      setRow(await getProjectRow(idRef.current));
      setNotice('Moved back to drafts. The site drops it after the next deploy.');
      void queryClient.invalidateQueries({ queryKey: ['projects'] });
    } catch (error) {
      setNotice(`Unpublishing failed: ${errorMessage(error)}`);
    }
  };

  const slugError = form.formState.errors.slug?.message;
  const heading = values.text.en.name || (row ? row.slug : 'New project');
  const altForLocale = Object.fromEntries(imagePaths.map((p) => [p, values.alt[p]?.[locale] ?? '']));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <Link to="/projects" className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
            <ArrowLeft aria-hidden="true" className="size-4" /> Projects
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[26px] font-semibold tracking-[-0.02em]">{heading}</h1>
            {row && <ArticleStatus article={row} />}
          </div>
          <SaveStatus state={saveState} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isPublished && (
            <Button
              variant="ghost"
              onClick={() => {
                setConfirmUnpublish(true);
              }}
            >
              Unpublish
            </Button>
          )}
          <Button variant="outline" onClick={() => void save()} disabled={saveState.kind === 'saving'}>
            {isPublished ? 'Save' : 'Save draft'}
          </Button>
          <Button
            onClick={() => void publish()}
            disabled={!ready || publishing || (isPublished && !pendingChanges)}
            title={ready ? undefined : 'Finish the checklist to publish'}
          >
            {publishing ? 'Publishing…' : isPublished ? (pendingChanges ? 'Publish changes' : 'Published') : 'Publish'}
          </Button>
        </div>
      </header>

      <p className="text-[13px] text-ink-muted">
        Publishing marks the change as ready. It goes live on the site with Publish changes on the{' '}
        <Link to="/overview" className="font-medium underline">
          Overview
        </Link>
        .
      </p>

      {notice && (
        <p role="status" className="rounded-card border border-card-border bg-surface px-4 py-3 text-sm">
          {notice}
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div role="tablist" aria-label="Language" className="flex gap-1 border-b border-card-border">
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                role="tab"
                id={`tab-${l}`}
                aria-selected={locale === l}
                aria-controls="language-panel"
                onClick={() => {
                  setLocale(l);
                }}
                className={cn(
                  '-mb-px flex min-h-11 cursor-pointer items-center gap-2 border-b-2 px-3 text-sm font-medium',
                  locale === l ? 'border-ink text-ink' : 'border-transparent text-ink-muted hover:text-ink',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2 rounded-full',
                    isWritten(l) ? 'bg-accent-ink' : 'border border-rule bg-transparent',
                  )}
                />
                {LOCALE_NAMES[l]}
                <span className="sr-only">{isWritten(l) ? '(written)' : '(not written)'}</span>
              </button>
            ))}
          </div>

          <div
            id="language-panel"
            role="tabpanel"
            onBlur={() => void save()}
            aria-labelledby={`tab-${locale}`}
            className="flex flex-col gap-4"
          >
            {showCopyBanner && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-card-border bg-surface px-4 py-3 text-sm">
                <span>{LOCALE_NAMES[locale]} is not written yet. Start from the English text and translate it.</span>
                <Button variant="outline" size="sm" onClick={copyFromEnglish}>
                  <Copy aria-hidden="true" /> Copy from English
                </Button>
              </div>
            )}

            <Panel aria-label={`Text (${LOCALE_NAMES[locale]})`} lang={locale}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={text.name}
                  onChange={(event) => {
                    onName(event.target.value);
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tagline">Tagline</Label>
                <Textarea
                  id="tagline"
                  rows={2}
                  value={text.tagline}
                  onChange={(event) => {
                    setText({ tagline: event.target.value });
                  }}
                />
                <FieldNote>
                  Shown under the name and in lists. Inline Markdown works: *italic*, **bold** and links.
                </FieldNote>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="idea">The idea</Label>
                <Textarea
                  id="idea"
                  rows={5}
                  value={text.idea}
                  onChange={(event) => {
                    setText({ idea: event.target.value });
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="role">My role</Label>
                <Textarea
                  id="role"
                  rows={5}
                  value={text.role}
                  onChange={(event) => {
                    setText({ role: event.target.value });
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="next">What’s next</Label>
                <Textarea
                  id="next"
                  rows={4}
                  value={text.next}
                  onChange={(event) => {
                    setText({ next: event.target.value });
                  }}
                />
              </div>
            </Panel>

            <Panel aria-labelledby="features-title" lang={locale}>
              <PanelTitle id="features-title">Key features ({LOCALE_NAMES[locale]})</PanelTitle>
              {text.features.length === 0 && <FieldNote>No features yet.</FieldNote>}
              {text.features.map((feature, index) => {
                const n = index + 1;
                return (
                  <fieldset
                    // Features have no id; the position is their identity while editing.
                    key={index}
                    className="flex flex-col gap-2 rounded-card border border-card-border p-3"
                  >
                    <legend className="px-1 text-[13px] font-semibold">Feature {n}</legend>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`feature-title-${String(n)}`}>Feature {n} title</Label>
                      <Input
                        id={`feature-title-${String(n)}`}
                        value={feature.title}
                        onChange={(event) => {
                          setFeature(index, { title: event.target.value });
                        }}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor={`feature-description-${String(n)}`}>Feature {n} description</Label>
                      <Textarea
                        id={`feature-description-${String(n)}`}
                        rows={2}
                        value={feature.description}
                        onChange={(event) => {
                          setFeature(index, { description: event.target.value });
                        }}
                      />
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        disabled={index === 0}
                        onClick={() => {
                          setText({ features: moveItem(text.features, index, index - 1) });
                        }}
                      >
                        <ArrowUp aria-hidden="true" /> Move feature {n} up
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        disabled={index === text.features.length - 1}
                        onClick={() => {
                          setText({ features: moveItem(text.features, index, index + 1) });
                        }}
                      >
                        <ArrowDown aria-hidden="true" /> Move feature {n} down
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => {
                          setText({ features: text.features.filter((_, i) => i !== index) });
                        }}
                      >
                        <Trash2 aria-hidden="true" /> Remove feature {n}
                      </Button>
                    </div>
                  </fieldset>
                );
              })}
              <Button
                variant="outline"
                className="min-h-11 self-start"
                onClick={() => {
                  setText({ features: [...text.features, { title: '', description: '' }] });
                }}
              >
                <Plus aria-hidden="true" /> Add feature
              </Button>
            </Panel>
          </div>
        </div>

        <aside className="flex flex-col gap-4" aria-label="Project settings" onBlur={() => void save()}>
          <Checklist items={checklist} />

          <Panel aria-labelledby="settings-title">
            <PanelTitle id="settings-title">Settings</PanelTitle>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="slug">Slug</Label>
              <div className="flex gap-2">
                <Input
                  id="slug"
                  className="font-mono text-sm"
                  readOnly={!slugUnlocked}
                  aria-invalid={Boolean(slugError) || slugTaken.data === true}
                  onInput={() => {
                    setSlugTouched(true);
                  }}
                  {...register('slug')}
                />
                {!slugUnlocked && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setConfirmSlug(true);
                    }}
                  >
                    Change
                  </Button>
                )}
              </div>
              {slugError && values.slug !== '' ? (
                <FieldNote tone="error">Use lowercase letters, digits and single hyphens.</FieldNote>
              ) : null}
              {slugTaken.data === true && <FieldNote tone="error">Another project already uses this slug.</FieldNote>}
              {slugUnlocked && row?.last_published_at && values.slug !== row.slug && (
                <FieldNote tone="warning">The old address /work/{row.slug}/ will redirect to the new one.</FieldNote>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kind">Kind</Label>
              <Select id="kind" {...register('kind')}>
                {PROJECT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABELS[k]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sort-order">Sort order</Label>
              <Input id="sort-order" type="number" step={1} {...register('sortOrder', { valueAsNumber: true })} />
              <FieldNote>Lower numbers come first on the Work page.</FieldNote>
            </div>
          </Panel>

          <Panel aria-labelledby="stack-title">
            <PanelTitle id="stack-title">Stack</PanelTitle>
            <fieldset className="grid grid-cols-1 gap-x-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <legend className="sr-only">Tools used</legend>
              {TECH_KEYS.map((key) => (
                <label
                  key={key}
                  htmlFor={`tech-${key}`}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm"
                >
                  <input
                    id={`tech-${key}`}
                    type="checkbox"
                    className="size-4 accent-[#111]"
                    checked={values.stack.includes(key)}
                    onChange={(event) => {
                      toggleTech(key, event.target.checked);
                    }}
                  />
                  {TECHS[key]}
                </label>
              ))}
            </fieldset>
          </Panel>

          <Panel aria-labelledby="links-title">
            <PanelTitle id="links-title">Links</PanelTitle>
            {URL_FIELDS.map(({ key, label }) => (
              <div key={key} className="flex flex-col gap-1.5">
                <Label htmlFor={key}>{label}</Label>
                <Input
                  id={key}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  aria-invalid={urlError(values[key])}
                  {...register(key)}
                />
                {urlError(values[key]) && <FieldNote tone="error">Use a full https:// address.</FieldNote>}
              </div>
            ))}
            <FieldNote>Empty links are not shown on the site.</FieldNote>
          </Panel>

          <CoverPanel
            path={values.coverPath}
            alt={values.coverPath ? (altForLocale[values.coverPath] ?? '') : ''}
            localeLabel={LOCALE_NAMES[locale]}
            onPath={(path) => {
              setValue('coverPath', path, { shouldDirty: true });
            }}
            onAlt={(alt) => {
              if (values.coverPath) setAlt(values.coverPath, alt);
            }}
          />

          <GalleryPanel
            paths={values.galleryPaths}
            alt={altForLocale}
            localeLabel={LOCALE_NAMES[locale]}
            onPaths={(paths) => {
              setValue('galleryPaths', paths, { shouldDirty: true });
            }}
            onAlt={setAlt}
          />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmSlug}
        onOpenChange={setConfirmSlug}
        title="Change the slug of a published project?"
        description="Its address changes. The old address redirects to the new one, but links shared with the old one take an extra hop."
        confirmLabel="Change slug"
        onConfirm={() => {
          setSlugUnlocked(true);
          setSlugTouched(true);
        }}
      />
      <ConfirmDialog
        open={confirmUnpublish}
        onOpenChange={setConfirmUnpublish}
        title="Move back to drafts?"
        description="The project disappears from the site after the next deploy. You can publish it again later."
        confirmLabel="Unpublish"
        onConfirm={() => void unpublish()}
      />
    </div>
  );
}

function SaveStatus({ state }: { state: SaveState }) {
  const text = {
    idle: '',
    dirty: 'Unsaved changes',
    saving: 'Saving…',
    saved: state.kind === 'saved' ? `Saved ${formatUpdated(state.at)}` : '',
    blocked: state.kind === 'blocked' ? state.message : '',
    error: state.kind === 'error' ? `Not saved: ${state.message}` : '',
  }[state.kind];
  return (
    <p
      role="status"
      aria-live="polite"
      data-testid="save-status"
      className={cn('min-h-5 text-[13px]', state.kind === 'error' ? 'text-[#b42318]' : 'text-ink-subtle')}
    >
      {text}
    </p>
  );
}

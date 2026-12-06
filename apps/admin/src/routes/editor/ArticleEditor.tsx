import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  countWords,
  hasUnpublishedChanges,
  isValidSlug,
  LOCALE_NAMES,
  LOCALES,
  publishChecklist,
  readingMinutes,
  slugify,
  slugSchema,
  TOPICS,
  type Locale,
} from '@sx/shared';
import { ArrowLeft, Copy, Eye, EyeOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { ArticleStatus } from '../../components/ArticleStatus';
import { RichEditor } from '../../components/editor/RichEditor';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote, Input, Label, Select } from '../../components/ui/input';
import { env } from '../../env';
import {
  emptyDraft,
  getArticleRow,
  isSlugTaken,
  publishArticle,
  saveArticle,
  saveErrorMessage,
  unpublishArticle,
  type ArticleDraft,
  type ArticleRow,
  type LoadedArticle,
} from '../../lib/articles';
import { mediaUrl } from '../../lib/supabase';
import { cn, errorMessage, formatUpdated } from '../../lib/utils';
import { TOPIC_LABELS } from '../ArticlesList';
import { Checklist } from './Checklist';
import { CoverPanel } from './CoverPanel';
import { SearchPanel } from './SearchPanel';
import { useDebounced } from './useDebounced';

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

interface ArticleEditorProps {
  initial: LoadedArticle | null;
  /** Called once when a new article is first saved. */
  onCreated: (id: string) => void;
}

function sitePath(locale: Locale, slug: string): string {
  return `${locale === 'en' ? '' : `/${locale}`}/writing/${slug || '…'}/`;
}

export function ArticleEditor({ initial, onCreated }: ArticleEditorProps) {
  const queryClient = useQueryClient();
  const form = useForm<ArticleDraft>({
    defaultValues: initial?.draft ?? emptyDraft(),
    resolver: zodResolver(formSchema) as never,
    mode: 'onChange',
  });
  const { register, setValue, getValues, control } = form;
  const values = useWatch({ control }) as ArticleDraft;

  const [row, setRow] = useState<ArticleRow | null>(initial?.row ?? null);
  const [locale, setLocale] = useState<Locale>('en');
  const [editorKey, setEditorKey] = useState(0);
  const [preview, setPreview] = useState(false);
  const [html, setHtml] = useState('');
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
        message: draft.slug ? 'Fix the slug to save.' : 'Add an English title to save.',
      });
      return false;
    }
    const savingVersion = version.current;
    setSaveState({ kind: 'saving' });
    const run = saveArticle(idRef.current, draft)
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
        void queryClient.invalidateQueries({ queryKey: ['articles'] });
        return true;
      })
      .catch((error: unknown) => {
        setSaveState({ kind: 'error', message: saveErrorMessage(error) });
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
    queryKey: ['slug-taken', debouncedSlug, row?.id],
    queryFn: () => isSlugTaken(debouncedSlug, row?.id),
    enabled: isValidSlug(debouncedSlug),
  });

  const checklist = useMemo(
    () =>
      publishChecklist({
        slug: values.slug,
        slugTaken: slugTaken.data === true,
        coverPath: values.coverPath,
        coverAlt: values.coverAlt.en ?? '',
        translations: LOCALES.map((l) => ({ locale: l, ...values.text[l] })),
      }),
    [values, slugTaken.data],
  );
  const ready = checklist.every((item) => item.ok);
  const words = countWords(text.body_md);
  const written = (l: Locale) => values.text[l].title.trim() !== '';
  const showCopyBanner =
    locale !== 'en' &&
    written('en') &&
    [text.title, text.summary, text.body_md, text.meta_description].every((v) => v.trim() === '');

  const isPublished = row?.status === 'published';
  const pendingChanges = row ? hasUnpublishedChanges(row) || saveState.kind === 'dirty' : true;

  // --- Actions ----------------------------------------------------------------
  const onTitle = (title: string) => {
    setValue(`text.${locale}.title`, title, { shouldDirty: true });
    if (locale === 'en' && !slugTouched && !row?.last_published_at) {
      setValue('slug', slugify(title), { shouldDirty: true, shouldValidate: true });
    }
  };

  const copyFromEnglish = () => {
    setValue(`text.${locale}`, { ...values.text.en }, { shouldDirty: true });
    setEditorKey((k) => k + 1);
  };

  const publish = async () => {
    setNotice(undefined);
    setPublishing(true);
    try {
      if (!(await save()) || !idRef.current) return;
      await publishArticle(idRef.current, getValues('publishDate'));
      const fresh = await getArticleRow(idRef.current);
      setRow(fresh);
      if (fresh.published_at) setValue('publishDate', fresh.published_at.slice(0, 10));
      savedVersion.current = version.current;
      setSaveState({ kind: 'saved', at: new Date().toISOString() });
      setNotice('Published. It goes live with Publish changes on the Overview.');
      void queryClient.invalidateQueries({ queryKey: ['articles'] });
    } catch (error) {
      setNotice(`Publishing failed: ${errorMessage(error)}`);
    } finally {
      setPublishing(false);
    }
  };

  const unpublish = async () => {
    if (!idRef.current) return;
    try {
      await unpublishArticle(idRef.current);
      setRow(await getArticleRow(idRef.current));
      setNotice('Moved back to drafts. The site drops it after the next deploy.');
      void queryClient.invalidateQueries({ queryKey: ['articles'] });
    } catch (error) {
      setNotice(`Unpublishing failed: ${errorMessage(error)}`);
    }
  };

  const slugError = form.formState.errors.slug?.message;
  const heading = values.text.en.title || (row ? row.slug : 'New article');

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <Link to="/articles" className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
            <ArrowLeft aria-hidden="true" className="size-4" /> Articles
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
          <Button
            variant="outline"
            aria-pressed={preview}
            onClick={() => {
              setPreview((p) => !p);
            }}
          >
            {preview ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            {preview ? 'Edit' : 'Preview'}
          </Button>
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
                    written(l) ? 'bg-accent-ink' : 'border border-rule bg-transparent',
                  )}
                />
                {LOCALE_NAMES[l]}
                <span className="sr-only">{written(l) ? '(written)' : '(not written)'}</span>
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

            {preview ? (
              <article
                lang={locale}
                className="flex flex-col gap-6 rounded-card border border-card-border bg-bg px-6 py-10 md:px-12"
                aria-label="Preview"
              >
                <h2 className="font-display text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.05] tracking-[-0.03em]">
                  {text.title}
                </h2>
                {text.summary && <p className="text-xl leading-relaxed text-ink-muted">{text.summary}</p>}
                {values.coverPath && (
                  <img
                    src={mediaUrl(values.coverPath)}
                    alt={values.coverAlt[locale] ?? values.coverAlt.en ?? ''}
                    className="w-full rounded-card"
                  />
                )}
                <div className="prose max-w-[720px]" dangerouslySetInnerHTML={{ __html: html }} />
              </article>
            ) : null}

            <div className={cn('flex flex-col gap-4', preview && 'hidden')}>
              <div className="flex flex-col rounded-card border border-card-border bg-surface focus-within:border-ink/40">
                <div className="flex flex-col gap-4 px-6 pb-5 pt-6">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="title" className="eyebrow-admin">
                      Title
                    </label>
                    <input
                      id="title"
                      lang={locale}
                      value={text.title}
                      onChange={(event) => {
                        onTitle(event.target.value);
                      }}
                      className="w-full bg-transparent font-display text-[34px] font-bold leading-tight tracking-[-0.03em] text-ink focus-visible:outline-offset-4"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="summary" className="eyebrow-admin">
                      Summary
                    </label>
                    <textarea
                      id="summary"
                      lang={locale}
                      rows={2}
                      className="w-full resize-none bg-transparent text-lg leading-relaxed text-ink-muted focus-visible:outline-offset-4"
                      {...register(`text.${locale}.summary`)}
                    />
                  </div>
                </div>
                <RichEditor
                  key={`${locale}-${String(editorKey)}`}
                  lang={locale}
                  label={`Text (${LOCALE_NAMES[locale]})`}
                  initialMarkdown={text.body_md}
                  onChange={(markdown) => {
                    setValue(`text.${locale}.body_md`, markdown, { shouldDirty: true });
                  }}
                  onHtml={setHtml}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-[13px] text-ink-subtle" data-testid="stats">
                  {words.toLocaleString('en')} {words === 1 ? 'word' : 'words'} · {readingMinutes(words)} min read
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-4" aria-label="Article settings" onBlur={() => void save()}>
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
              {slugTaken.data === true && <FieldNote tone="error">Another article already uses this slug.</FieldNote>}
              {slugUnlocked && row?.last_published_at && values.slug !== row.slug && (
                <FieldNote tone="warning">The old address /writing/{row.slug}/ will redirect to the new one.</FieldNote>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="topic">Topic</Label>
              <Select id="topic" {...register('topic')}>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {TOPIC_LABELS[t]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="publish-date">Publish date</Label>
              <Input id="publish-date" type="date" {...register('publishDate')} />
              <FieldNote>Empty uses the day you publish.</FieldNote>
            </div>
            <label htmlFor="featured" className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
              <input id="featured" type="checkbox" className="size-4 accent-[#111]" {...register('featured')} />
              Featured on Writing page
            </label>
          </Panel>

          <CoverPanel
            path={values.coverPath}
            alt={values.coverAlt[locale] ?? ''}
            localeLabel={LOCALE_NAMES[locale]}
            onPath={(path) => {
              setValue('coverPath', path, { shouldDirty: true });
            }}
            onAlt={(alt) => {
              setValue(`coverAlt.${locale}`, alt, { shouldDirty: true });
            }}
          />

          <SearchPanel
            title={text.title}
            summary={text.summary}
            meta={text.meta_description}
            url={`${env.siteUrl.replace(/^https?:\/\//, '')}${sitePath(locale, values.slug)}`}
            localeLabel={LOCALE_NAMES[locale]}
            onMeta={(meta) => {
              setValue(`text.${locale}.meta_description`, meta, { shouldDirty: true });
            }}
          />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmSlug}
        onOpenChange={setConfirmSlug}
        title="Change the slug of a published article?"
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
        description="The article disappears from the site after the next deploy. You can publish it again later."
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

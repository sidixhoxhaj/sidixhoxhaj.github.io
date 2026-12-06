import { LOCALES, socialLinkError, SOCIAL_LINK_FIELDS, type Locale } from '@sx/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SaveState } from '../../components/SaveStatus';
import { saveSiteSettings, saveSiteText, type SiteDraft } from '../../lib/settings';
import { errorMessage } from '../../lib/utils';

/** Autosave this long after the last change. */
const AUTOSAVE_MS = 2500;

const settingsKey = (draft: SiteDraft) =>
  JSON.stringify([draft.social, draft.allowAiCrawlers, draft.google, draft.bing, draft.photoPath, draft.photoAlt]);
const textKey = (draft: SiteDraft, locale: Locale) => JSON.stringify(draft.texts[locale]);

/** Problems with the social links, by key. Empty when all are fine. */
export function socialErrors(draft: SiteDraft): Partial<Record<string, string>> {
  const errors: Partial<Record<string, string>> = {};
  for (const { key } of SOCIAL_LINK_FIELDS) {
    const problem = socialLinkError(draft.social[key]);
    if (problem) errors[key] = problem;
  }
  return errors;
}

/**
 * Keeps the draft in state and saves it a moment after the last change, when the window is hidden
 * and on demand. Only the languages and the settings row that changed are written.
 */
export function useSiteAutosave(initial: SiteDraft) {
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<SaveState>({ kind: 'idle' });
  const draftRef = useRef(initial);
  const version = useRef(0);
  const savedVersion = useRef(0);
  const inFlight = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saved = useRef({
    settings: settingsKey(initial),
    texts: Object.fromEntries(LOCALES.map((l) => [l, textKey(initial, l)])) as Record<Locale, string>,
  });

  const save = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) await inFlight.current;
    if (version.current === savedVersion.current) return true;
    const current = draftRef.current;
    const savingVersion = version.current;
    setState({ kind: 'saving' });
    const run = (async () => {
      for (const locale of LOCALES) {
        const key = textKey(current, locale);
        if (key === saved.current.texts[locale]) continue;
        await saveSiteText(locale, current.texts[locale]);
        saved.current.texts[locale] = key;
      }
      if (settingsKey(current) !== saved.current.settings) {
        if (Object.keys(socialErrors(current)).length > 0) {
          setState({ kind: 'blocked', message: 'Fix the social links to save the other settings.' });
          return false;
        }
        await saveSiteSettings(current);
        saved.current.settings = settingsKey(current);
      }
      savedVersion.current = savingVersion;
      setState(version.current === savingVersion ? { kind: 'saved', at: new Date().toISOString() } : { kind: 'dirty' });
      return true;
    })()
      .catch((error: unknown) => {
        setState({ kind: 'error', message: errorMessage(error) });
        return false;
      })
      .finally(() => {
        inFlight.current = null;
      });
    inFlight.current = run;
    return run;
  }, []);

  const update = useCallback(
    (change: (draft: SiteDraft) => SiteDraft) => {
      draftRef.current = change(draftRef.current);
      setDraft(draftRef.current);
      version.current += 1;
      setState({ kind: 'dirty' });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(), AUTOSAVE_MS);
    },
    [save],
  );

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
      void save();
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

  return { draft, update, save, state };
}

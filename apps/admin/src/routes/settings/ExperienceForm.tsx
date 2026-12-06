import { LOCALE_NAMES, TECHS, type Locale, type Tech } from '@sx/shared';
import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { FieldNote, Input, Label, Textarea } from '../../components/ui/input';
import { cn, errorMessage } from '../../lib/utils';
import { experienceDraftError, saveExperience, type ExperienceDraft } from '../../lib/settings';

interface ExperienceFormProps {
  initial: ExperienceDraft;
  locale: Locale;
  nextSortOrder: number;
  onCancel: () => void;
  onSaved: () => void;
}

/** Add or edit one role. Saved with the button, not automatically. */
export function ExperienceForm({ initial, locale, nextSortOrder, onCancel, onSaved }: ExperienceFormProps) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const text = draft.texts[locale];
  const problem = experienceDraftError(draft);

  const setText = (key: 'role' | 'description', value: string) => {
    setDraft((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts[locale], [key]: value } } }));
  };
  const toggle = (key: Tech) => {
    setDraft((d) => ({ ...d, stack: d.stack.includes(key) ? d.stack.filter((k) => k !== key) : [...d.stack, key] }));
  };

  const submit = () => {
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(undefined);
    saveExperience(draft, nextSortOrder)
      .then(onSaved)
      .catch((saveError: unknown) => {
        setError(`Not saved: ${errorMessage(saveError)}`);
        setSaving(false);
      });
  };

  return (
    <form
      aria-label={draft.id ? 'Edit role' : 'New role'}
      className="flex flex-col gap-4 rounded-card border border-rule bg-bg p-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h3 className="text-[15px] font-semibold">{draft.id ? 'Edit role' : 'New role'}</h3>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="exp-company">Company</Label>
        <Input
          id="exp-company"
          value={draft.company}
          onChange={(event) => {
            setDraft((d) => ({ ...d, company: event.target.value }));
          }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="exp-start">Start month</Label>
          <Input
            id="exp-start"
            type="month"
            value={draft.start}
            onChange={(event) => {
              setDraft((d) => ({ ...d, start: event.target.value }));
            }}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="exp-end">End month</Label>
          <Input
            id="exp-end"
            type="month"
            value={draft.current ? '' : draft.end}
            disabled={draft.current}
            onChange={(event) => {
              setDraft((d) => ({ ...d, end: event.target.value }));
            }}
          />
        </div>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium">
        <input
          type="checkbox"
          className="size-5 cursor-pointer accent-ink"
          checked={draft.current}
          onChange={(event) => {
            setDraft((d) => ({ ...d, current: event.target.checked }));
          }}
        />
        Current role (no end date)
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold">Stack</legend>
        <FieldNote>The tools shown as icons on the Career page.</FieldNote>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(TECHS) as [Tech, string][]).map(([key, name]) => {
            const on = draft.stack.includes(key);
            return (
              <label
                key={key}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border px-3.5 text-sm font-medium focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
                  on
                    ? 'border-ink bg-ink text-bg'
                    : 'border-rule bg-surface text-ink-muted hover:border-ink hover:text-ink',
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => {
                    toggle(key);
                  }}
                />
                {name}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div lang={locale} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[13px] font-semibold">Text in {LOCALE_NAMES[locale]}</h4>
          {locale !== 'en' && (
            <Button
              variant="outline"
              size="sm"
              disabled={text.role !== '' || text.description !== ''}
              onClick={() => {
                setDraft((d) => ({ ...d, texts: { ...d.texts, [locale]: { ...d.texts.en } } }));
              }}
            >
              <Copy aria-hidden="true" /> Copy from English
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="exp-role">Role</Label>
          <Input
            id="exp-role"
            value={text.role}
            onChange={(event) => {
              setText('role', event.target.value);
            }}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="exp-description">Description</Label>
          <Textarea
            id="exp-description"
            rows={4}
            value={text.description}
            onChange={(event) => {
              setText('description', event.target.value);
            }}
          />
          <FieldNote>Empty fields show the English text on the other language pages.</FieldNote>
        </div>
      </div>

      {error && (
        <FieldNote tone="error" role="alert">
          {error}
        </FieldNote>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" className="min-h-11" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" className="min-h-11" disabled={saving}>
          {saving ? 'Saving…' : draft.id ? 'Save role' : 'Add role'}
        </Button>
      </div>
    </form>
  );
}

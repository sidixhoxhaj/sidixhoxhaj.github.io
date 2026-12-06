import { LOCALE_NAMES, type Locale } from '@sx/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import { Panel, PanelTitle } from '../../components/ui/card';
import { FieldNote } from '../../components/ui/input';
import {
  deleteExperience,
  emptyExperienceDraft,
  loadExperience,
  moveExperience,
  toExperienceDraft,
  type ExperienceDraft,
  type ExperienceEntry,
} from '../../lib/settings';
import { errorMessage } from '../../lib/utils';
import { ExperienceForm } from './ExperienceForm';

const monthFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const month = (date: string) => monthFormat.format(new Date(`${date.slice(0, 7)}-01T00:00:00Z`));

/** Roles on the Career page: add, edit, delete and reorder. Each role is saved with its own button. */
export function ExperienceSection({ locale }: { locale: Locale }) {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['settings', 'experience'], queryFn: loadExperience });
  const [editing, setEditing] = useState<ExperienceDraft | null>(null);
  const [toDelete, setToDelete] = useState<ExperienceEntry | null>(null);
  const [message, setMessage] = useState<string>();
  const entries = query.data ?? [];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['settings', 'experience'] });

  const move = (id: string, direction: -1 | 1) => {
    setMessage(undefined);
    moveExperience(entries, id, direction)
      .then(refresh)
      .catch((error: unknown) => {
        setMessage(`Could not move the role: ${errorMessage(error)}`);
      });
  };

  const remove = (entry: ExperienceEntry) => {
    setMessage(undefined);
    deleteExperience(entry.id)
      .then(() => {
        if (editing?.id === entry.id) setEditing(null);
        return refresh();
      })
      .catch((error: unknown) => {
        setMessage(`Could not delete the role: ${errorMessage(error)}`);
      });
  };

  return (
    <Panel aria-labelledby="experience-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <PanelTitle id="experience-title">Experience</PanelTitle>
          <FieldNote>
            The roles on the Career page, newest first as ordered here. Role and description are shown in the language
            chosen above.
          </FieldNote>
        </div>
        {!editing && (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setEditing(emptyExperienceDraft());
            }}
          >
            <Plus aria-hidden="true" /> Add role
          </Button>
        )}
      </div>

      {message && (
        <FieldNote tone="error" role="alert">
          {message}
        </FieldNote>
      )}
      {query.isError && (
        <FieldNote tone="error" role="alert">
          Could not load the roles: {errorMessage(query.error)}
        </FieldNote>
      )}

      {editing && (
        <ExperienceForm
          key={editing.id ?? 'new'}
          initial={editing}
          locale={locale}
          nextSortOrder={entries.length}
          onCancel={() => {
            setEditing(null);
          }}
          onSaved={() => {
            setEditing(null);
            void refresh();
          }}
        />
      )}

      {!query.isPending && entries.length === 0 && !editing && (
        <p className="text-sm text-ink-muted">No roles yet. Add the first one.</p>
      )}

      <ol aria-label="Roles" className="flex flex-col divide-y divide-card-border border-y border-card-border">
        {entries.map((entry, index) => {
          const role = entry.texts[locale].role || entry.texts.en.role;
          return (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold">{entry.company}</span>
                <span className="text-sm text-ink-muted">
                  {role || 'No role written'} · {month(entry.start_date)} to{' '}
                  {entry.end_date ? month(entry.end_date) : 'now'}
                </span>
                {entry.texts[locale].role === '' && locale !== 'en' && (
                  <span className="text-[13px] text-ink-subtle">
                    Shows the English role on the {LOCALE_NAMES[locale]} pages.
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${entry.company} up`}
                  disabled={index === 0}
                  onClick={() => {
                    move(entry.id, -1);
                  }}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${entry.company} down`}
                  disabled={index === entries.length - 1}
                  onClick={() => {
                    move(entry.id, 1);
                  }}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  aria-label={`Edit ${entry.company}`}
                  onClick={() => {
                    setEditing(toExperienceDraft(entry));
                  }}
                >
                  <Pencil aria-hidden="true" /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${entry.company}`}
                  onClick={() => {
                    setToDelete(entry);
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
        title="Delete this role?"
        description={`${toDelete?.company ?? ''} and its text in every language are removed from the Career page after the next deploy. This cannot be undone.`}
        confirmLabel="Delete role"
        danger
        onConfirm={() => {
          if (toDelete) remove(toDelete);
          setToDelete(null);
        }}
      />
    </Panel>
  );
}

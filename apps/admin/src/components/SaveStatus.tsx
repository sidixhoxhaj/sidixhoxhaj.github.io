import { cn, formatUpdated } from '../lib/utils';

export type SaveState =
  | { kind: 'idle' }
  | { kind: 'dirty' }
  | { kind: 'saving' }
  | { kind: 'saved'; at: string }
  | { kind: 'blocked'; message: string }
  | { kind: 'error'; message: string };

/** "Saved just now", "Saving…" and friends, announced politely to screen readers. */
export function SaveStatus({ state }: { state: SaveState }) {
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
      className={cn(
        'min-h-5 text-[13px]',
        state.kind === 'error' ? 'text-[#b42318]' : state.kind === 'blocked' ? 'text-[#8a5a00]' : 'text-ink-subtle',
      )}
    >
      {text}
    </p>
  );
}

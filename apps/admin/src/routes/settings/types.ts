import type { SiteDraft } from '../../lib/settings';

/** Applies a change to the settings draft and schedules the autosave. */
export type Update = (change: (draft: SiteDraft) => SiteDraft) => void;

import { describe, expect, it } from 'vitest';
import {
  deployStatusFromRun,
  findRunForDeploy,
  isDeployActive,
  isDeployStuck,
  waitingToDeploy,
  type WaitingCandidate,
} from './deploys';

describe('deployStatusFromRun', () => {
  it.each(['queued', 'waiting', 'requested', 'pending'])('maps %s to queued', (status) => {
    expect(deployStatusFromRun({ status, conclusion: null })).toBe('queued');
  });
  it('maps in_progress to running', () => {
    expect(deployStatusFromRun({ status: 'in_progress', conclusion: null })).toBe('running');
  });
  it('maps a successful completed run to success', () => {
    expect(deployStatusFromRun({ status: 'completed', conclusion: 'success' })).toBe('success');
  });
  it.each(['failure', 'cancelled', 'timed_out', 'skipped', null])('maps completed + %s to failed', (conclusion) => {
    expect(deployStatusFromRun({ status: 'completed', conclusion })).toBe('failed');
  });
  it('keeps an unknown state open', () => {
    expect(deployStatusFromRun({ status: 'something_new', conclusion: null })).toBe('running');
  });
});

describe('deploy helpers', () => {
  it('knows which statuses are active', () => {
    expect(isDeployActive('queued')).toBe(true);
    expect(isDeployActive('running')).toBe(true);
    expect(isDeployActive('success')).toBe(false);
    expect(isDeployActive('failed')).toBe(false);
  });

  it('marks an open deploy older than 15 minutes as stuck', () => {
    const now = Date.parse('2026-12-07T12:00:00Z');
    expect(isDeployStuck({ status: 'queued', created_at: '2026-12-07T11:44:00Z' }, now)).toBe(true);
    expect(isDeployStuck({ status: 'queued', created_at: '2026-12-07T11:50:00Z' }, now)).toBe(false);
    expect(isDeployStuck({ status: 'running', created_at: '2026-12-07T10:00:00Z' }, now)).toBe(true);
    expect(isDeployStuck({ status: 'success', created_at: '2026-12-07T10:00:00Z' }, now)).toBe(false);
  });

  it('finds the run whose title carries the deploy id', () => {
    const runs = [
      { id: 1, display_title: 'Deploy site schedule', name: 'Deploy site' },
      { id: 2, display_title: 'Deploy site 7c1f', name: 'Deploy site' },
    ];
    expect(findRunForDeploy(runs, '7c1f')?.id).toBe(2);
    expect(findRunForDeploy(runs, 'zzzz')).toBeUndefined();
  });
});

describe('waitingToDeploy', () => {
  const item = (id: string, kind: WaitingCandidate['kind'], changedAt: string | null): WaitingCandidate => ({
    kind,
    id,
    label: id,
    changedAt,
  });
  const candidates = [
    item('old-article', 'article', '2026-12-01T10:00:00Z'),
    item('new-article', 'article', '2026-12-05T10:00:00Z'),
    item('draft', 'project', null),
    item('settings', 'settings', '2026-12-06T10:00:00Z'),
  ];

  it('lists everything dated when nothing was ever deployed, newest first', () => {
    expect(waitingToDeploy(candidates, null).map((c) => c.id)).toEqual(['settings', 'new-article', 'old-article']);
  });

  it('lists only what changed after the last successful deploy', () => {
    expect(waitingToDeploy(candidates, '2026-12-03T00:00:00Z').map((c) => c.id)).toEqual(['settings', 'new-article']);
  });

  it('is empty when the deploy is newer than every change', () => {
    expect(waitingToDeploy(candidates, '2026-12-07T00:00:00Z')).toEqual([]);
  });

  it('ignores items that were never published', () => {
    expect(waitingToDeploy(candidates, null).some((c) => c.id === 'draft')).toBe(false);
  });
});

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { activeDeploy, fetchDeployStatus, startDeploy, type DeployRow, type DeployStatusResult } from '../lib/deploys';

const POLL_MS = 5000;

/**
 * Deploy state for the Overview and the AI Lab page: the latest deploys, the one in progress, and
 * `start`. While a deploy is queued or running the status is polled every 5 seconds; otherwise it
 * is read once. When a deploy ends, what waits to deploy is read again.
 */
export type DeployState = ReturnType<typeof useDeploy>;

export function useDeploy() {
  const queryClient = useQueryClient();
  const [startedId, setStartedId] = useState<string>();
  const status = useQuery({
    queryKey: ['deploy-status'],
    queryFn: fetchDeployStatus,
    retry: false,
    refetchInterval: (query) => (query.state.data && activeDeploy(query.state.data.deploys) ? POLL_MS : false),
  });
  const deploys = status.data?.deploys;
  const active = deploys ? activeDeploy(deploys) : undefined;

  const wasActive = useRef(false);
  useEffect(() => {
    if (wasActive.current && !active) {
      void queryClient.invalidateQueries({ queryKey: ['waiting'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
    }
    wasActive.current = active !== undefined;
  }, [active, queryClient]);

  const start = useMutation({
    mutationFn: startDeploy,
    onSuccess: (deploy) => {
      setStartedId(deploy.id);
      queryClient.setQueryData<DeployStatusResult>(['deploy-status'], (old) => ({
        ...old,
        deploys: [deploy, ...(old?.deploys ?? []).filter((d) => d.id !== deploy.id)],
      }));
      void queryClient.invalidateQueries({ queryKey: ['deploy-status'] });
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['deploy-status'] });
    },
  });

  /** The deploy to report on: the one in progress, or the one started from this page once it ends. */
  const shown: DeployRow | undefined = active ?? deploys?.find((d) => d.id === startedId);
  return { status, deploys: deploys ?? [], active, shown, start };
}

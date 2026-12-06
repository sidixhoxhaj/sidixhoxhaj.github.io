import { useQuery } from '@tanstack/react-query';
import { PageHeader } from '../../components/ui/PageHeader';
import { loadSiteDraft } from '../../lib/settings';
import { errorMessage } from '../../lib/utils';
import { SettingsForm } from './SettingsForm';

/** Site text, photo, experience, social links and search settings. */
export function SettingsPage() {
  const query = useQuery({ queryKey: ['settings', 'site'], queryFn: loadSiteDraft, staleTime: Infinity, gcTime: 0 });

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Settings" subtitle="Loading…" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Settings" />
        <p role="alert" className="text-sm text-[#b42318]">
          Could not load the settings: {errorMessage(query.error)}
        </p>
      </div>
    );
  }
  return <SettingsForm initial={query.data} />;
}

import { useCallback, useState } from 'react';
import { uploadImage } from '../../lib/media';
import { errorMessage } from '../../lib/utils';

export interface UploadEntry {
  id: string;
  name: string;
  state: 'uploading' | 'done' | 'error';
  error?: string;
}

/** Uploads files in parallel and keeps the state of each one for the queue list. */
export function useUploads(onUploaded: () => void) {
  const [entries, setEntries] = useState<UploadEntry[]>([]);

  const patch = useCallback((id: string, change: Partial<UploadEntry>) => {
    setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));
  }, []);

  const add = useCallback(
    (files: File[]) => {
      const fresh: UploadEntry[] = files.map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        state: 'uploading',
      }));
      setEntries((current) => [...current, ...fresh]);
      files.forEach((file, index) => {
        const entry = fresh[index];
        if (!entry) return;
        uploadImage(file)
          .then(() => {
            patch(entry.id, { state: 'done' });
          })
          .catch((error: unknown) => {
            patch(entry.id, { state: 'error', error: errorMessage(error) });
          })
          .finally(onUploaded);
      });
    },
    [onUploaded, patch],
  );

  const clear = useCallback(() => {
    setEntries((current) => current.filter((entry) => entry.state === 'uploading'));
  }, []);

  return { entries, add, clear, busy: entries.some((entry) => entry.state === 'uploading') };
}

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getProject } from '../../lib/projects';
import { errorMessage } from '../../lib/utils';
import { ProjectEditor } from './ProjectEditor';

/**
 * /projects/new and /projects/:id. A new project gets its id on the first save; the URL then
 * changes to /projects/:id without remounting the editor (it keeps its state).
 */
export function ProjectEditorPage() {
  const { id = 'new' } = useParams();
  const navigate = useNavigate();
  const [created, setCreated] = useState<string>();
  const isNew = id === 'new' || id === created;

  const project = useQuery({
    queryKey: ['project', id],
    queryFn: () => getProject(id),
    enabled: !isNew,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  if (!isNew && project.isPending) return <p className="text-sm text-ink-muted">Loading project…</p>;
  if (!isNew && project.error) {
    return (
      <div role="alert" className="flex flex-col gap-3">
        <h1 className="text-[26px] font-semibold">Project not found</h1>
        <p className="text-sm text-ink-muted">{errorMessage(project.error)}</p>
        <Link to="/projects" className="text-sm underline">
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <ProjectEditor
      key={isNew ? 'new' : id}
      initial={isNew ? null : (project.data ?? null)}
      onCreated={(newId) => {
        setCreated(newId);
        void navigate(`/projects/${newId}`, { replace: true });
      }}
    />
  );
}

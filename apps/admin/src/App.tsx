import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { AdminLayout } from './components/layout/AdminLayout';
import { RequireAdmin } from './components/layout/RequireAdmin';
import { AuthProvider } from './lib/auth';
import { ArticlesListPage } from './routes/ArticlesList';
import { ArticleEditorPage } from './routes/editor/ArticleEditorPage';
import { LoginPage } from './routes/Login';
import { MediaPage } from './routes/media/MediaPage';
import { OverviewPage } from './routes/overview/OverviewPage';
import { ProjectEditorPage } from './routes/projects/ProjectEditorPage';
import { ProjectsListPage } from './routes/projects/ProjectsListPage';
import { SettingsPage } from './routes/settings/SettingsPage';
import { SkillsPage } from './routes/skills/SkillsPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAdmin />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/overview" replace /> },
          { path: 'overview', element: <OverviewPage /> },
          { path: 'articles', element: <ArticlesListPage /> },
          { path: 'articles/:id', element: <ArticleEditorPage /> },
          { path: 'projects', element: <ProjectsListPage /> },
          { path: 'projects/:id', element: <ProjectEditorPage /> },
          { path: 'ai', element: <SkillsPage /> },
          { path: 'media', element: <MediaPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <Navigate to="/overview" replace /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

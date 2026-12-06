import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { AdminLayout } from './components/layout/AdminLayout';
import { RequireAdmin } from './components/layout/RequireAdmin';
import { AuthProvider } from './lib/auth';
import { ArticlesListPage } from './routes/ArticlesList';
import { ArticleEditorPage } from './routes/editor/ArticleEditorPage';
import { LoginPage } from './routes/Login';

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
          { index: true, element: <Navigate to="/articles" replace /> },
          { path: 'articles', element: <ArticlesListPage /> },
          { path: 'articles/:id', element: <ArticleEditorPage /> },
          { path: '*', element: <Navigate to="/articles" replace /> },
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

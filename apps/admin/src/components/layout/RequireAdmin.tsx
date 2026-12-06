import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../lib/auth';

/** Every admin screen sits behind this: only a two-factor admin session gets through. */
export function RequireAdmin() {
  const { stage } = useAuth();
  const location = useLocation();
  if (stage === 'loading') {
    return <p className="p-10 text-sm text-ink-muted">Loading…</p>;
  }
  if (stage !== 'admin') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

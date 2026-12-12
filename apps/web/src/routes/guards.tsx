import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@repo/shared';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { useAuth } from '@/contexts/auth-context';
import { ForbiddenPage } from '@/pages/forbidden-page';
import { PATHS } from './paths';

/**
 * Renders child routes only for signed-in users (optionally with one of
 * `roles`). Visitors are sent to /login and returned afterwards.
 *
 * NOTE: this is UX only. The API enforces every permission on the server.
 */
export function ProtectedRoute({ roles, children }: { roles?: Role[]; children?: ReactNode }) {
  const { status, hasRole } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingState label="Restoring your session…" fullScreen />;
  if (status === 'unauthenticated') {
    return (
      <Navigate to={PATHS.login} replace state={{ from: location.pathname + location.search }} />
    );
  }
  if (roles && !hasRole(...roles)) return <ForbiddenPage />;
  return children ?? <Outlet />;
}

/**
 * Login/register pages: signed-in users are sent on. After a successful login
 * this guard performs the redirect, back to the page that required sign-in
 * (`state.from`, set by ProtectedRoute) or to the dashboard.
 */
export function GuestRoute({ children }: { children?: ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <LoadingState fullScreen />;
  if (status === 'authenticated') {
    const from = (location.state as { from?: unknown } | null)?.from;
    return <Navigate to={safeRedirect(from)} replace />;
  }
  return children ?? <Outlet />;
}

/** Only allow internal paths (prevents open-redirect attacks). */
function safeRedirect(target: unknown): string {
  return typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')
    ? target
    : PATHS.dashboard;
}

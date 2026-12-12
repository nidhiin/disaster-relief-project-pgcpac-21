import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role } from '@repo/shared';
import type { AuthContextValue, AuthStatus } from '@/contexts/auth-context';
import { GuestRoute, ProtectedRoute } from '@/routes/guards';

const auth = vi.hoisted(() => ({ current: {} as Partial<AuthContextValue> }));
vi.mock('@/contexts/auth-context', () => ({ useAuth: () => auth.current }));

function setAuth(status: AuthStatus, ...held: Role[]) {
  auth.current = {
    status,
    user:
      status === 'authenticated'
        ? {
            id: '1',
            name: 'Test',
            email: 't@example.com',
            roles: held,
            isActive: true,
            createdAt: '',
            updatedAt: '',
          }
        : null,
    hasRole: (...roles: Role[]) => held.some((role) => roles.includes(role)),
  };
}

function renderAt(path: string | { pathname: string; state: unknown }) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <p>Login page</p> },
      { element: <GuestRoute />, children: [{ path: '/register', element: <p>Register page</p> }] },
      {
        path: '/dashboard',
        element: (
          <ProtectedRoute>
            <p>Dashboard</p>
          </ProtectedRoute>
        ),
      },
      {
        element: <ProtectedRoute roles={['ADMIN']} />,
        children: [{ path: '/admin', element: <p>Admin area</p> }],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('ProtectedRoute', () => {
  beforeEach(() => setAuth('unauthenticated'));

  it('shows a loader while the session is being restored', () => {
    setAuth('loading');
    renderAt('/dashboard');
    expect(screen.getByRole('status')).toHaveTextContent(/restoring/i);
  });

  it('redirects visitors to /login and remembers where they were going', () => {
    const router = renderAt('/dashboard');
    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: '/dashboard' });
  });

  it('renders the page for signed-in users', () => {
    setAuth('authenticated', 'CITIZEN');
    renderAt('/dashboard');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('blocks users without the required role', () => {
    setAuth('authenticated', 'CITIZEN');
    renderAt('/admin');
    expect(screen.queryByText('Admin area')).not.toBeInTheDocument();
    expect(screen.getByText('Access denied')).toBeInTheDocument();
  });

  it('allows users with the required role', () => {
    setAuth('authenticated', 'ADMIN');
    renderAt('/admin');
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });
});

describe('GuestRoute', () => {
  it('sends signed-in users to the dashboard', () => {
    setAuth('authenticated', 'CITIZEN');
    renderAt('/register');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('returns users to the page that required sign-in', () => {
    setAuth('authenticated', 'ADMIN');
    renderAt({ pathname: '/register', state: { from: '/admin' } });
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });

  it('ignores redirect targets outside the app', () => {
    setAuth('authenticated', 'CITIZEN');
    renderAt({ pathname: '/register', state: { from: '//evil.example.com' } });
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });
});

import { createBrowserRouter, type RouteObject } from 'react-router';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { ROLES } from '@repo/shared';
import { RouteError } from '@/components/route-error';
import { LoginPage } from '@/features/auth/login-page';
import { RegisterPage } from '@/features/auth/register-page';
import { AppLayout } from '@/layouts/app-layout';
import { PublicLayout } from '@/layouts/public-layout';
import { DashboardPage } from '@/pages/dashboard-page';
import { LandingPage } from '@/pages/landing-page';
import { NotFoundPage } from '@/pages/not-found-page';
import { ProfilePage } from '@/pages/profile-page';
import { GuestRoute, ProtectedRoute } from './guards';
import { PATHS } from './paths';

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    // Shown while a lazy route's code loads on the very first page view.
    hydrateFallbackElement: <LoadingState fullScreen />,
    children: [
      // Public pages
      {
        element: <PublicLayout />,
        children: [
          { path: PATHS.home, element: <LandingPage /> },
          {
            element: <GuestRoute />,
            children: [
              { path: PATHS.login, element: <LoginPage /> },
              { path: PATHS.register, element: <RegisterPage /> },
            ],
          },
        ],
      },
      // Signed-in pages
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: PATHS.dashboard, element: <DashboardPage /> },
              { path: PATHS.profile, element: <ProfilePage /> },
              {
                path: PATHS.disasters,
                lazy: async () => ({
                  Component: (await import('@/pages/disasters-page')).DisastersPage,
                }),
              },
              {
                path: PATHS.camps,
                lazy: async () => ({
                  Component: (await import('@/pages/camps-page')).CampsPage,
                }),
              },
              {
                path: `${PATHS.camps}/:id`,
                lazy: async () => ({
                  Component: (await import('@/pages/camp-detail-page')).CampDetailPage,
                }),
              },
              {
                path: `${PATHS.disasters}/:id`,
                lazy: async () => ({
                  Component: (await import('@/pages/disaster-detail-page')).DisasterDetailPage,
                }),
              },
              {
                // Role-based route: only ADMIN users.
                element: <ProtectedRoute roles={[ROLES.ADMIN]} />,
                children: [
                  {
                    path: PATHS.adminUsers,
                    lazy: async () => ({
                      Component: (await import('@/pages/admin-users-page')).AdminUsersPage,
                    }),
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        path: '*',
        element: <PublicLayout />,
        children: [{ path: '*', element: <NotFoundPage /> }],
      },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}

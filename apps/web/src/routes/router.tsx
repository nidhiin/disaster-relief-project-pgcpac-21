import { createBrowserRouter, type RouteObject } from 'react-router';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { RouteError } from '@/components/route-error';
import { AppLayout } from '@/layouts/app-layout';
import { PublicLayout } from '@/layouts/public-layout';
import { DashboardPage } from '@/pages/dashboard-page';
import { LandingPage } from '@/pages/landing-page';
import { NotFoundPage } from '@/pages/not-found-page';
import { PATHS } from './paths';

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    // Shown while a lazy route's code loads on the very first page view.
    hydrateFallbackElement: <LoadingState fullScreen />,
    children: [
      {
        element: <PublicLayout />,
        children: [{ path: PATHS.home, element: <LandingPage /> }],
      },
      {
        element: <AppLayout />,
        children: [{ path: PATHS.dashboard, element: <DashboardPage /> }],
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

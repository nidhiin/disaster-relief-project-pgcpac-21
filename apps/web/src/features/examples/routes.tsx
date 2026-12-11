import type { RouteObject } from 'react-router';
import { PATHS } from '@/routes/paths';

/**
 * DEMO ROUTES. Each page is lazy-loaded, so heavy libraries (Leaflet,
 * Recharts) are only downloaded when the page is opened.
 *
 * To remove all examples: delete `src/features/examples`, then remove
 * `exampleRoutes` from routes/router.tsx and `exampleNavGroup` from
 * config/navigation.ts.
 */
export const exampleRoutes: RouteObject[] = [
  {
    path: PATHS.examples.api,
    lazy: async () => ({ Component: (await import('./api/api-example-page')).ApiExamplePage }),
  },
  {
    path: PATHS.examples.forms,
    lazy: async () => ({ Component: (await import('./forms/form-example-page')).FormExamplePage }),
  },
  {
    path: PATHS.examples.charts,
    lazy: async () => ({
      Component: (await import('./charts/chart-example-page')).ChartExamplePage,
    }),
  },
  {
    path: PATHS.examples.map,
    lazy: async () => ({ Component: (await import('./map/map-example-page')).MapExamplePage }),
  },
  {
    path: PATHS.examples.realtime,
    lazy: async () => ({
      Component: (await import('./realtime/realtime-example-page')).RealtimeExamplePage,
    }),
  },
];

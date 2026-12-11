/** Every route path in one place, so links never go stale. */
export const PATHS = {
  home: '/',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  profile: '/profile',
  adminUsers: '/admin/users',
  examples: {
    api: '/examples/api',
    forms: '/examples/forms',
    charts: '/examples/charts',
    map: '/examples/map',
    realtime: '/examples/realtime',
  },
} as const;

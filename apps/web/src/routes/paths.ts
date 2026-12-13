/** Every route path in one place, so links never go stale. */
export const PATHS = {
  home: '/',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  profile: '/profile',
  adminUsers: '/admin/users',
  disasters: '/disasters',
  camps: '/camps',
} as const;

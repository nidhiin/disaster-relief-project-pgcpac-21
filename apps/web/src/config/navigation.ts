import { LayoutDashboardIcon, SirenIcon, TentIcon, UserIcon, UsersIcon } from 'lucide-react';
import { ROLES } from '@repo/shared';
import { PATHS } from '@/routes/paths';
import type { NavGroup } from '@/types/navigation';

/** Sidebar navigation. Items with `roles` are hidden from other users. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Application',
    items: [
      { title: 'Dashboard', to: PATHS.dashboard, icon: LayoutDashboardIcon },
      { title: 'Profile', to: PATHS.profile, icon: UserIcon },
    ],
  },
  {
    label: 'Relief',
    items: [
      { title: 'Disasters', to: PATHS.disasters, icon: SirenIcon },
      { title: 'Relief camps', to: PATHS.camps, icon: TentIcon },
    ],
  },
  {
    label: 'Administration',
    items: [{ title: 'Users', to: PATHS.adminUsers, icon: UsersIcon, roles: [ROLES.ADMIN] }],
  },
];

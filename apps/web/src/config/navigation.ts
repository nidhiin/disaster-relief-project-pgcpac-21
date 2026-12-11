import { LayoutDashboardIcon } from 'lucide-react';
import { PATHS } from '@/routes/paths';
import type { NavGroup } from '@/types/navigation';

/** Sidebar navigation. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Application',
    items: [{ title: 'Dashboard', to: PATHS.dashboard, icon: LayoutDashboardIcon }],
  },
];

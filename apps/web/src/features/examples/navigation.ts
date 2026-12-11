import { ActivityIcon, BarChart3Icon, FileTextIcon, MapIcon, ServerIcon } from 'lucide-react';
import { PATHS } from '@/routes/paths';
import type { NavGroup } from '@/types/navigation';

/** Sidebar entries for the demo pages. Delete with the examples feature. */
export const exampleNavGroup: NavGroup = {
  label: 'Examples',
  items: [
    { title: 'API requests', to: PATHS.examples.api, icon: ServerIcon },
    { title: 'Forms', to: PATHS.examples.forms, icon: FileTextIcon },
    { title: 'Charts', to: PATHS.examples.charts, icon: BarChart3Icon },
    { title: 'Map', to: PATHS.examples.map, icon: MapIcon },
    { title: 'Real-time', to: PATHS.examples.realtime, icon: ActivityIcon },
  ],
};

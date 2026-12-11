import type { LucideIcon } from 'lucide-react';
import type { Role } from '@repo/shared';

export interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  /** Only shown to these roles (omit = everyone signed in). */
  roles?: Role[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

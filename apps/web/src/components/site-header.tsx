import { useLocation } from 'react-router';
import { Separator } from '@repo/ui/components/separator';
import { SidebarTrigger } from '@repo/ui/components/sidebar';
import { NAV_GROUPS } from '@/config/navigation';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

/** Top navigation bar for authenticated pages. */
export function SiteHeader() {
  const { pathname } = useLocation();
  // The section you are in, detail pages included.
  const section = NAV_GROUPS.flatMap((group) => group.items).find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator
        orientation="vertical"
        className="mr-2 data-[orientation=vertical]:h-4 data-[orientation=vertical]:self-center"
      />
      {section ? <span className="text-sm font-semibold">{section.title}</span> : null}
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}

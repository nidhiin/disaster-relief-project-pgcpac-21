import { Badge } from '@repo/ui/components/badge';
import { Separator } from '@repo/ui/components/separator';
import { SidebarTrigger } from '@repo/ui/components/sidebar';
import { useSocket } from '@/contexts/socket-context';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

const STATUS_LABEL = {
  connected: 'Live',
  connecting: 'Connecting…',
  disconnected: 'Offline',
} as const;

/** Top navigation bar for authenticated pages. */
export function SiteHeader() {
  const { status } = useSocket();
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
      <div className="ml-auto flex items-center gap-2">
        <Badge
          variant={status === 'connected' ? 'secondary' : 'outline'}
          aria-live="polite"
          title="Real-time connection status"
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${status === 'connected' ? 'bg-emerald-500' : status === 'connecting' ? 'bg-amber-500' : 'bg-muted-foreground'}`}
          />
          {STATUS_LABEL[status]}
        </Badge>
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}

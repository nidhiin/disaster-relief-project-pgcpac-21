import { BoxesIcon } from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { Button } from '@repo/ui/components/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { APP_NAME } from '@/config/app';
import { PATHS } from '@/routes/paths';

/** Layout for public pages (the landing page). */
export function PublicLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-background">
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Link to={PATHS.home} className="flex items-center gap-2 font-semibold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BoxesIcon className="size-4" aria-hidden="true" />
            </span>
            {APP_NAME}
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Button asChild size="sm">
              <Link to={PATHS.dashboard}>Open dashboard</Link>
            </Button>
          </div>
        </nav>
      </header>
      <main id="main-content" className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {APP_NAME}. MIT licensed.
      </footer>
    </div>
  );
}

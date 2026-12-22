import { TentIcon } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router';
import { Button } from '@repo/ui/components/button';
import { cn } from '@repo/ui/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';
import { APP_NAME } from '@/config/app';
import { useAuth } from '@/contexts/auth-context';
import { PATHS } from '@/routes/paths';

/** Layout for public pages (landing, login, register). */
export function PublicLayout() {
  const { status } = useAuth();
  // On the landing page the header is part of the sky.
  const inSky = useLocation().pathname === PATHS.home;
  return (
    <div className="flex min-h-svh flex-col">
      <header className={cn(inSky ? 'bg-sky' : 'border-b bg-background')}>
        <nav
          aria-label="Main"
          className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-4"
        >
          <Link
            to={PATHS.home}
            className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap sm:text-base"
          >
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-lg',
                inSky ? 'bg-coral text-white' : 'bg-primary text-primary-foreground',
              )}
            >
              <TentIcon className="size-4" aria-hidden="true" />
            </span>
            {APP_NAME}
          </Link>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {/* No room for it on the narrowest phones. */}
            <span className="contents max-[359px]:hidden">
              <ThemeToggle />
            </span>
            {status === 'authenticated' ? (
              <Button asChild size="sm">
                <Link to={PATHS.dashboard}>Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to={PATHS.login}>Log in</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className={cn(inSky && 'bg-coral hover:bg-coral-shade text-white')}
                >
                  <Link to={PATHS.register}>Sign up</Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      </header>
      <main id="main-content" className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {APP_NAME}
      </footer>
    </div>
  );
}

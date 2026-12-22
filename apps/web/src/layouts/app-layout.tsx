import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';
import { SidebarInset, SidebarProvider } from '@repo/ui/components/sidebar';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { AppSidebar } from '@/components/app-sidebar';
import { ErrorBoundary } from '@/components/error-boundary';
import { SiteHeader } from '@/components/site-header';

/** Layout for signed-in pages: sidebar + header + content. */
export function AppLayout() {
  const location = useLocation();
  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <AppSidebar />
      {/* A raised panel on the tinted canvas; the screen scrolls inside it. */}
      <SidebarInset className="min-w-0 overflow-hidden md:peer-data-[variant=inset]:ring-1 md:peer-data-[variant=inset]:ring-border/70">
        <SiteHeader />
        {/* Keyed by path, so each screen starts at the top. */}
        <div key={location.pathname} className="min-h-0 flex-1 overflow-y-auto">
          <div
            id="main-content"
            className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8"
          >
            {/* Reset the boundary when navigating so one broken page doesn't stick. */}
            <ErrorBoundary key={location.pathname}>
              <Suspense fallback={<LoadingState />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

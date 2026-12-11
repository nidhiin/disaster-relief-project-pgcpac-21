import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';
import { SidebarInset, SidebarProvider } from '@repo/ui/components/sidebar';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { AppSidebar } from '@/components/app-sidebar';
import { ErrorBoundary } from '@/components/error-boundary';
import { SiteHeader } from '@/components/site-header';
import { SocketProvider } from '@/contexts/socket-context';

/** Layout for signed-in pages: sidebar + header + content. */
export function AppLayout() {
  const location = useLocation();
  return (
    <SocketProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <SiteHeader />
          <div id="main-content" className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            {/* Reset the boundary when navigating so one broken page doesn't stick. */}
            <ErrorBoundary key={location.pathname}>
              <Suspense fallback={<LoadingState />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </SocketProvider>
  );
}

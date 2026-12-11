import {
  ActivityIcon,
  ArrowRightIcon,
  DatabaseIcon,
  ShieldIcon,
  UserIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card';
import { Skeleton } from '@repo/ui/components/skeleton';
import { PageHeader } from '@/components/page-header';
import { NAV_GROUPS } from '@/config/navigation';
import { useAuth } from '@/contexts/auth-context';
import { useSocket } from '@/contexts/socket-context';
import { useAsync } from '@/hooks/use-async';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { systemApi } from '@/services/system.service';

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
        <CardAction>
          <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
        </CardAction>
      </CardHeader>
    </Card>
  );
}

/** Generic dashboard: replace the cards with your application's data. */
export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { status } = useSocket();
  const readiness = useAsync((signal) => systemApi.ready(signal), []);

  const quickLinks = NAV_GROUPS.flatMap((g) => g.items).filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  return (
    <>
      <PageHeader
        title={`Welcome, ${user?.name ?? ''}`}
        description="Here is an overview of your workspace."
      />
      <section aria-label="Status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={UserIcon}
          label="Signed in as"
          value={<span className="truncate text-base">{user?.email}</span>}
        />
        <StatCard icon={ShieldIcon} label="Role" value={<Badge>{user?.role}</Badge>} />
        <StatCard
          icon={DatabaseIcon}
          label="API readiness"
          value={
            readiness.isLoading ? (
              <Skeleton className="h-7 w-24" />
            ) : readiness.error ? (
              <Badge variant="destructive">Unreachable</Badge>
            ) : (
              <Badge variant={readiness.data?.status === 'ready' ? 'secondary' : 'destructive'}>
                {readiness.data?.status === 'ready' ? 'Ready' : 'Not ready'}
              </Badge>
            )
          }
        />
        <StatCard
          icon={ActivityIcon}
          label="Real-time"
          value={<Badge variant="outline">{status}</Badge>}
        />
      </section>
      <section aria-labelledby="quick-links" className="space-y-3">
        <h2 id="quick-links" className="text-lg font-semibold">
          Quick links
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((item) => (
            <Button key={item.to} asChild variant="outline" className="h-auto justify-between py-3">
              <Link to={item.to}>
                <span className="flex items-center gap-2">
                  <item.icon aria-hidden="true" />
                  {item.title}
                </span>
                <ArrowRightIcon aria-hidden="true" />
              </Link>
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}

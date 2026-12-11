import {
  ActivityIcon,
  DatabaseIcon,
  LayersIcon,
  LockIcon,
  MapIcon,
  ShieldCheckIcon,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@repo/ui/components/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card';
import { APP_DESCRIPTION, APP_NAME } from '@/config/app';
import { useAuth } from '@/contexts/auth-context';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';

const FEATURES: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: LayersIcon,
    title: 'Monorepo',
    description: 'Turborepo + npm workspaces with shared types, schemas and UI.',
  },
  {
    icon: LockIcon,
    title: 'Authentication',
    description: 'JWT access tokens in memory, rotating refresh tokens in HttpOnly cookies.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Role-based access',
    description: 'ADMIN and USER roles enforced by the API and reflected in the UI.',
  },
  {
    icon: DatabaseIcon,
    title: 'MySQL + Prisma',
    description: 'Typed queries, migrations and an idempotent seed script.',
  },
  {
    icon: ActivityIcon,
    title: 'Real-time',
    description: 'Authenticated Socket.IO with shared, strongly typed events.',
  },
  {
    icon: MapIcon,
    title: 'Maps & charts',
    description: 'Leaflet with OpenStreetMap and Recharts examples, easy to remove.',
  },
];

export function LandingPage() {
  useDocumentTitle('');
  const { status } = useAuth();
  return (
    <>
      <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center md:py-28">
        <h1 className="text-4xl font-bold tracking-tight text-balance md:text-5xl">{APP_NAME}</h1>
        <p className="max-w-xl text-lg text-balance text-muted-foreground">{APP_DESCRIPTION}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {status === 'authenticated' ? (
            <Button asChild size="lg">
              <Link to={PATHS.dashboard}>Go to dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild size="lg">
                <Link to={PATHS.register}>Create an account</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={PATHS.login}>Log in</Link>
              </Button>
            </>
          )}
        </div>
      </section>
      <section aria-labelledby="features-heading" className="mx-auto w-full max-w-6xl px-4 pb-20">
        <h2 id="features-heading" className="sr-only">
          Features
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <Card className="h-full">
                <CardHeader>
                  <Icon className="mb-2 size-6 text-primary" aria-hidden="true" />
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

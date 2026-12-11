import { Link } from 'react-router';
import { Button } from '@repo/ui/components/button';
import { APP_DESCRIPTION, APP_NAME } from '@/config/app';
import { useAuth } from '@/contexts/auth-context';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';

export function LandingPage() {
  useDocumentTitle('');
  const { status } = useAuth();
  return (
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
  );
}

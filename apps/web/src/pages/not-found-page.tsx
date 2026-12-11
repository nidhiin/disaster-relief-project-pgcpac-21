import { Link } from 'react-router';
import { Button } from '@repo/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@repo/ui/components/empty';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <Empty className="min-h-[60svh]">
      <EmptyHeader>
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <EmptyTitle>Page not found</EmptyTitle>
        <EmptyDescription>
          The page you are looking for does not exist or has moved.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to={PATHS.home}>Go home</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

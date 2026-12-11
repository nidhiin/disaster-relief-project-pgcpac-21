import { ShieldAlertIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@repo/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@repo/ui/components/empty';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';

export function ForbiddenPage() {
  useDocumentTitle('Access denied');
  return (
    <Empty className="min-h-[60svh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShieldAlertIcon />
        </EmptyMedia>
        <EmptyTitle>Access denied</EmptyTitle>
        <EmptyDescription>You do not have permission to view this page.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="outline">
          <Link to={PATHS.dashboard}>Back to dashboard</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

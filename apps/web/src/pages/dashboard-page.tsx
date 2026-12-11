import { PageHeader } from '@/components/page-header';
import { useDocumentTitle } from '@/hooks/use-document-title';

export function DashboardPage() {
  useDocumentTitle('Dashboard');

  return <PageHeader title="Dashboard" />;
}

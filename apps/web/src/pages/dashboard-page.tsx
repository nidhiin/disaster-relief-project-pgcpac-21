import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/contexts/auth-context';
import { useDocumentTitle } from '@/hooks/use-document-title';

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();

  return <PageHeader title="Dashboard" description={user ? `Welcome, ${user.name}.` : undefined} />;
}

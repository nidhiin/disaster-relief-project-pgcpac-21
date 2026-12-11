import { RefreshCwIcon } from 'lucide-react';
import type { ExampleItemDto } from '@repo/shared';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@repo/ui/components/table';
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/components/tabs';
import { DataPagination } from '@repo/ui/composites/data-pagination';
import { ErrorState } from '@repo/ui/composites/error-state';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { PageHeader } from '@/components/page-header';
import { useAsync } from '@/hooks/use-async';
import { parsePage, useQueryParams } from '@/hooks/use-query-params';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { examplesApi } from './examples.service';

const CATEGORIES = ['all', 'alpha', 'beta', 'gamma'] as const satisfies readonly (
  ExampleItemDto['category'] | 'all'
)[];
type Category = (typeof CATEGORIES)[number];

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

/**
 * DEMO: an authenticated, paginated API call (GET /api/v1/examples).
 * Leave this page open for more than 15 minutes: the next request
 * transparently refreshes the expired access token.
 */
export function ApiExamplePage() {
  useDocumentTitle('API example');
  const [query, setQuery] = useQueryParams({ page: '1', category: 'all' });
  const page = parsePage(query.page);
  const category: Category = isCategory(query.category) ? query.category : 'all';

  const { data, error, isLoading, reload } = useAsync(
    (signal) =>
      examplesApi.list({ page, pageSize: 8, ...(category !== 'all' ? { category } : {}) }, signal),
    [page, category],
  );

  return (
    <>
      <PageHeader
        title="API requests"
        description="Typed requests through the shared Axios client and API contracts."
      />
      <Card>
        <CardHeader>
          <CardTitle>GET /api/v1/examples</CardTitle>
          <CardDescription>Fictional items, filtered and paginated on the server.</CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" onClick={reload} disabled={isLoading}>
              <RefreshCwIcon className={isLoading ? 'animate-spin' : undefined} /> Reload
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs
            value={category}
            onValueChange={(value) => {
              setQuery({ category: value, page: '1' });
            }}
          >
            <TabsList>
              {CATEGORIES.map((c) => (
                <TabsTrigger key={c} value={c} className="capitalize">
                  {c}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {error ? (
            <ErrorState message={error.message} onRetry={reload} />
          ) : !data ? (
            <LoadingState />
          ) : (
            <>
              <Table aria-busy={isLoading}>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs">{item.id}</TableCell>
                      <TableCell>{item.title}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {item.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{item.value}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <DataPagination
                page={data.meta.pagination.page}
                totalPages={data.meta.pagination.totalPages}
                onPageChange={(next) => {
                  setQuery({ page: String(next) });
                }}
                disabled={isLoading}
              />
              <details className="text-sm">
                <summary className="cursor-pointer font-medium">Raw response</summary>
                <pre className="mt-2 max-h-72 overflow-auto rounded-md bg-muted p-4 text-xs">
                  {JSON.stringify(data, null, 2)}
                </pre>
              </details>
            </>
          )}
        </CardContent>
      </Card>
    </>
  );
}

import { SearchIcon, TentIcon } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { CAMP_STATUSES, ROLES } from '@repo/shared';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import { Card, CardContent } from '@repo/ui/components/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@repo/ui/components/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@repo/ui/components/input-group';
import { NativeSelect, NativeSelectOption } from '@repo/ui/components/native-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@repo/ui/components/table';
import { DataPagination } from '@repo/ui/composites/data-pagination';
import { ErrorState } from '@repo/ui/composites/error-state';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { CampFormDialog } from '@/components/camp-form-dialog';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/contexts/auth-context';
import { useAsync } from '@/hooks/use-async';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { parsePage, useQueryParams } from '@/hooks/use-query-params';
import { PATHS } from '@/routes/paths';
import { campsApi } from '@/services/camps.service';

const PAGE_SIZE = 10;

export function CampsPage() {
  useDocumentTitle('Relief camps');
  const { hasRole } = useAuth();
  const [query, setQuery] = useQueryParams({ page: '1', search: '', status: '' });
  const page = parsePage(query.page);
  const deferredSearch = useDeferredValue(query.search.trim());
  const [creating, setCreating] = useState(false);

  const { data, error, isLoading, reload } = useAsync(
    (signal) =>
      campsApi.list(
        {
          page,
          pageSize: PAGE_SIZE,
          ...(deferredSearch ? { search: deferredSearch } : {}),
          ...(query.status ? { status: query.status } : {}),
        },
        signal,
      ),
    [page, deferredSearch, query.status],
  );

  return (
    <>
      <PageHeader
        title="Relief camps"
        description="Camps, their managers and how full they are."
        actions={
          hasRole(ROLES.ADMIN) ? (
            <Button
              onClick={() => {
                setCreating(true);
              }}
            >
              New camp
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2">
        <InputGroup className="max-w-sm">
          <InputGroupInput
            aria-label="Search camps"
            placeholder="Search by camp name"
            value={query.search}
            onChange={(e) => {
              setQuery({ search: e.target.value, page: '1' }, { replace: true });
            }}
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
        <NativeSelect
          aria-label="Status"
          value={query.status}
          onChange={(e) => {
            setQuery({ status: e.target.value, page: '1' });
          }}
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {CAMP_STATUSES.map((s) => (
            <NativeSelectOption key={s} value={s}>
              {s}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingState label="Loading camps" />
      ) : data && data.data.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <TentIcon />
            </EmptyMedia>
            <EmptyTitle>No camps found</EmptyTitle>
            <EmptyDescription>Try a different search, or register a new camp.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : data ? (
        <>
          <Card className="py-0">
            <CardContent className="px-0">
              <Table aria-busy={isLoading}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Camp</TableHead>
                    <TableHead>Disaster / area</TableHead>
                    <TableHead>Manager</TableHead>
                    <TableHead>Occupancy</TableHead>
                    <TableHead>Free places</TableHead>
                    <TableHead className="pr-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="pl-4 font-medium">
                        <Link className="hover:underline" to={`${PATHS.camps}/${c.id}`}>
                          {c.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {c.disasterName} / {c.areaName}
                      </TableCell>
                      <TableCell>{c.managerName}</TableCell>
                      <TableCell>
                        {c.currentOccupancy} / {c.capacity}
                      </TableCell>
                      <TableCell>{c.availablePlaces}</TableCell>
                      <TableCell className="pr-4">
                        <Badge variant={c.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {c.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              {data.meta.pagination.totalItems} camps · page {data.meta.pagination.page} of{' '}
              {data.meta.pagination.totalPages}
            </p>
            <DataPagination
              className="mx-0 w-auto"
              page={data.meta.pagination.page}
              totalPages={data.meta.pagination.totalPages}
              onPageChange={(next) => {
                setQuery({ page: String(next) });
              }}
              disabled={isLoading}
            />
          </div>
        </>
      ) : null}

      {creating ? (
        <CampFormDialog
          onClose={() => {
            setCreating(false);
          }}
          onSaved={() => {
            setCreating(false);
            reload();
          }}
        />
      ) : null}
    </>
  );
}

import { SearchIcon, TentIcon } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { CAMP_STATUSES, ROLES } from '@repo/shared';
import { Button } from '@repo/ui/components/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@repo/ui/components/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@repo/ui/components/input-group';
import { DataPagination } from '@repo/ui/composites/data-pagination';
import { ErrorState } from '@repo/ui/composites/error-state';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { CampFormDialog } from '@/components/camp-form-dialog';
import { OccupancyBar } from '@/components/occupancy-bar';
import { PageHeader } from '@/components/page-header';
import { CampStatusBadge } from '@/components/status-badge';
import { FilteredSummary, StatusPills } from '@/components/status-pills';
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

      <div className="flex flex-wrap items-center gap-3">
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
        <StatusPills
          label="Status"
          values={CAMP_STATUSES}
          value={query.status}
          onChange={(status) => {
            setQuery({ status, page: '1' });
          }}
        />
      </div>

      {data && (query.search || query.status) ? (
        <FilteredSummary
          count={data.meta.pagination.totalItems}
          nouns={['camp', 'camps']}
          onClear={() => {
            setQuery({ search: '', status: '', page: '1' });
          }}
        />
      ) : null}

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
          <ul
            aria-label="Relief camps"
            aria-busy={isLoading}
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {data.data.map((c) => (
              <li
                key={c.id}
                className="relative flex flex-col gap-4 rounded-xl border bg-card p-4 transition-shadow focus-within:ring-[3px] focus-within:ring-ring/50 hover:shadow-md"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-primary-muted-foreground"
                  >
                    <TentIcon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`${PATHS.camps}/${c.id}`}
                      className="block truncate font-semibold outline-none after:absolute after:inset-0 after:rounded-xl"
                    >
                      {c.name}
                    </Link>
                    <p className="truncate text-sm text-muted-foreground">
                      {c.disasterName} / {c.areaName}
                    </p>
                  </div>
                  <CampStatusBadge status={c.status} />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between gap-2 text-sm tabular-nums">
                    <span>
                      {c.currentOccupancy} / {c.capacity} places used
                    </span>
                    <span className="text-muted-foreground">{c.availablePlaces} free</span>
                  </div>
                  <OccupancyBar used={c.currentOccupancy} capacity={c.capacity} />
                </div>
                <p className="mt-auto border-t pt-3 text-xs text-muted-foreground">
                  Managed by {c.managerName}
                </p>
              </li>
            ))}
          </ul>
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

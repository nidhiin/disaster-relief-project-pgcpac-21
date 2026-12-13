import { SearchIcon, SirenIcon } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import { DISASTER_STATUSES, DISASTER_TYPES, ROLES, SEVERITIES } from '@repo/shared';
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
import { DisasterFormDialog } from '@/components/disaster-form-dialog';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/contexts/auth-context';
import { useAsync } from '@/hooks/use-async';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { parsePage, useQueryParams } from '@/hooks/use-query-params';
import { PATHS } from '@/routes/paths';
import { disastersApi } from '@/services/disasters.service';

const PAGE_SIZE = 10;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** Filter drop-down: "All" plus the given values. */
function Filter({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: string;
  values: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <NativeSelect
      aria-label={label}
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
      }}
    >
      <NativeSelectOption value="">{`All ${label.toLowerCase()}s`}</NativeSelectOption>
      {values.map((v) => (
        <NativeSelectOption key={v} value={v}>
          {v}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}

export function DisastersPage() {
  useDocumentTitle('Disasters');
  const { hasRole } = useAuth();
  const [query, setQuery] = useQueryParams({
    page: '1',
    search: '',
    type: '',
    severity: '',
    status: '',
  });
  const page = parsePage(query.page);
  const deferredSearch = useDeferredValue(query.search.trim());
  const [creating, setCreating] = useState(false);

  const { data, error, isLoading, reload } = useAsync(
    (signal) =>
      disastersApi.list(
        {
          page,
          pageSize: PAGE_SIZE,
          ...(deferredSearch ? { search: deferredSearch } : {}),
          ...(query.type ? { type: query.type } : {}),
          ...(query.severity ? { severity: query.severity } : {}),
          ...(query.status ? { status: query.status } : {}),
        },
        signal,
      ),
    [page, deferredSearch, query.type, query.severity, query.status],
  );

  return (
    <>
      <PageHeader
        title="Disasters"
        description="Registered disasters and their current status."
        actions={
          hasRole(ROLES.ADMIN) ? (
            <Button
              onClick={() => {
                setCreating(true);
              }}
            >
              New disaster
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2">
        <InputGroup className="max-w-sm">
          <InputGroupInput
            aria-label="Search disasters"
            placeholder="Search by name"
            value={query.search}
            onChange={(e) => {
              setQuery({ search: e.target.value, page: '1' }, { replace: true });
            }}
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
        <Filter
          label="Type"
          value={query.type}
          values={DISASTER_TYPES}
          onChange={(type) => {
            setQuery({ type, page: '1' });
          }}
        />
        <Filter
          label="Severity"
          value={query.severity}
          values={SEVERITIES}
          onChange={(severity) => {
            setQuery({ severity, page: '1' });
          }}
        />
        <Filter
          label="Status"
          value={query.status}
          values={DISASTER_STATUSES}
          onChange={(status) => {
            setQuery({ status, page: '1' });
          }}
        />
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingState label="Loading disasters" />
      ) : data && data.data.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SirenIcon />
            </EmptyMedia>
            <EmptyTitle>No disasters found</EmptyTitle>
            <EmptyDescription>Try different filters, or register a new disaster.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : data ? (
        <>
          <Card className="py-0">
            <CardContent className="px-0">
              <Table aria-busy={isLoading}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-4 text-right">Started</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="pl-4 font-medium">
                        <Link className="hover:underline" to={`${PATHS.disasters}/${d.id}`}>
                          {d.name}
                        </Link>
                      </TableCell>
                      <TableCell>{d.type}</TableCell>
                      <TableCell>{d.severity ?? '-'}</TableCell>
                      <TableCell>
                        <Badge variant={d.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {d.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        {dateFormat.format(new Date(d.startDate))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              {data.meta.pagination.totalItems} disasters · page {data.meta.pagination.page} of{' '}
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
        <DisasterFormDialog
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

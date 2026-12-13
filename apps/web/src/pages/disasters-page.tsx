import {
  ActivityIcon,
  CloudRainIcon,
  FlameIcon,
  MountainIcon,
  SearchIcon,
  SirenIcon,
  SunIcon,
  WindIcon,
  type LucideIcon,
} from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router';
import {
  DISASTER_STATUSES,
  DISASTER_TYPES,
  ROLES,
  SEVERITIES,
  type DisasterType,
} from '@repo/shared';
import { Button } from '@repo/ui/components/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@repo/ui/components/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@repo/ui/components/input-group';
import { NativeSelect, NativeSelectOption } from '@repo/ui/components/native-select';
import { DataPagination } from '@repo/ui/composites/data-pagination';
import { ErrorState } from '@repo/ui/composites/error-state';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { DisasterFormDialog } from '@/components/disaster-form-dialog';
import { PageHeader } from '@/components/page-header';
import { DisasterStatusBadge, SeverityBadge } from '@/components/status-badge';
import { humanise } from '@/utils/humanise';
import { FilteredSummary, StatusPills } from '@/components/status-pills';
import { useAuth } from '@/contexts/auth-context';
import { useAsync } from '@/hooks/use-async';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { parsePage, useQueryParams } from '@/hooks/use-query-params';
import { PATHS } from '@/routes/paths';
import { disastersApi } from '@/services/disasters.service';

const PAGE_SIZE = 10;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

const TYPE_ICONS: Record<DisasterType, LucideIcon> = {
  FLOOD: CloudRainIcon,
  CYCLONE: WindIcon,
  EARTHQUAKE: ActivityIcon,
  LANDSLIDE: MountainIcon,
  FIRE: FlameIcon,
  DROUGHT: SunIcon,
  OTHER: SirenIcon,
};

/** Filter drop-down: "All" plus the given values. */
function Filter({
  label,
  allLabel,
  value,
  values,
  onChange,
}: {
  label: string;
  allLabel: string;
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
      <NativeSelectOption value="">{allLabel}</NativeSelectOption>
      {values.map((v) => (
        <NativeSelectOption key={v} value={v}>
          {humanise(v)}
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

      <div className="flex flex-wrap items-center gap-3">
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
          allLabel="All types"
          value={query.type}
          values={DISASTER_TYPES}
          onChange={(type) => {
            setQuery({ type, page: '1' });
          }}
        />
        <Filter
          label="Severity"
          allLabel="All severities"
          value={query.severity}
          values={SEVERITIES}
          onChange={(severity) => {
            setQuery({ severity, page: '1' });
          }}
        />
        <StatusPills
          label="Status"
          values={DISASTER_STATUSES}
          value={query.status}
          onChange={(status) => {
            setQuery({ status, page: '1' });
          }}
        />
      </div>

      {data && (query.search || query.type || query.severity || query.status) ? (
        <FilteredSummary
          count={data.meta.pagination.totalItems}
          nouns={['disaster', 'disasters']}
          onClear={() => {
            setQuery({ search: '', type: '', severity: '', status: '', page: '1' });
          }}
        />
      ) : null}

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
          <ul
            aria-label="Disasters"
            aria-busy={isLoading}
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {data.data.map((d) => {
              const Icon = TYPE_ICONS[d.type as DisasterType] ?? SirenIcon;
              return (
                <li
                  key={d.id}
                  className="relative flex flex-col gap-4 rounded-xl border bg-card p-4 transition-shadow focus-within:ring-[3px] focus-within:ring-ring/50 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-primary-muted-foreground"
                    >
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`${PATHS.disasters}/${d.id}`}
                        className="block truncate font-semibold outline-none after:absolute after:inset-0 after:rounded-xl"
                      >
                        {d.name}
                      </Link>
                      <p className="text-sm text-muted-foreground">{humanise(d.type)}</p>
                    </div>
                    <DisasterStatusBadge status={d.status} />
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                    <SeverityBadge severity={d.severity} />
                    <span>Started {dateFormat.format(new Date(d.startDate))}</span>
                  </div>
                </li>
              );
            })}
          </ul>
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

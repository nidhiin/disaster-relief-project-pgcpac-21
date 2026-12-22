import { SearchIcon, UsersIcon } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import type { UserDto } from '@repo/shared';
import { getInitials } from '@repo/shared';
import { Avatar, AvatarFallback } from '@repo/ui/components/avatar';
import { Button } from '@repo/ui/components/button';
import { Badge } from '@repo/ui/components/badge';
import { Card, CardContent } from '@repo/ui/components/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@repo/ui/components/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@repo/ui/components/input-group';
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
import { EditRolesDialog } from '@/components/edit-roles-dialog';
import { PageHeader } from '@/components/page-header';
import { humanise } from '@/utils/humanise';
import { useAsync } from '@/hooks/use-async';
import { parsePage, useQueryParams } from '@/hooks/use-query-params';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { usersApi } from '@/services/users.service';

const PAGE_SIZE = 10;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

/** ADMIN-only page (route guarded in the UI, endpoint guarded by the API). */
export function AdminUsersPage() {
  useDocumentTitle('Users');
  // Page and search live in the URL (?page=2&search=ada): shareable and Back-friendly.
  const [query, setQuery] = useQueryParams({ page: '1', search: '' });
  const page = parsePage(query.page);
  const search = query.search;
  const deferredSearch = useDeferredValue(search.trim());
  const [editing, setEditing] = useState<UserDto | null>(null);

  const { data, error, isLoading, reload } = useAsync(
    (signal) =>
      usersApi.list(
        { page, pageSize: PAGE_SIZE, ...(deferredSearch ? { search: deferredSearch } : {}) },
        signal,
      ),
    [page, deferredSearch],
  );

  return (
    <>
      <PageHeader title="Users" description="All registered accounts (administrators only)." />
      <InputGroup className="max-w-sm">
        <InputGroupInput
          aria-label="Search users"
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => {
            setQuery({ search: e.target.value, page: '1' }, { replace: true });
          }}
        />
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
      </InputGroup>

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : isLoading && !data ? (
        <LoadingState label="Loading users" />
      ) : data && data.data.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>No users found</EmptyTitle>
            <EmptyDescription>Try a different search term.</EmptyDescription>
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
                    <TableHead>Email</TableHead>
                    <TableHead>Roles</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                    <TableHead className="pr-4 text-right">Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.data.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="pl-4 font-medium">
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-8" aria-hidden="true">
                            <AvatarFallback className="text-xs">
                              {getInitials(u.name)}
                            </AvatarFallback>
                          </Avatar>
                          {u.name}
                        </div>
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        {u.roles.map((role) => (
                          <Badge
                            key={role}
                            variant={role === 'ADMIN' ? 'info' : 'neutral'}
                            className="mr-1"
                          >
                            {humanise(role)}
                          </Badge>
                        ))}
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.isActive ? 'success' : 'neutral'}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditing(u);
                          }}
                        >
                          Edit roles
                        </Button>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        {dateFormat.format(new Date(u.createdAt))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              {data.meta.pagination.totalItems} users · page {data.meta.pagination.page} of{' '}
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

      {editing ? (
        <EditRolesDialog
          user={editing}
          onClose={() => {
            setEditing(null);
          }}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      ) : null}
    </>
  );
}

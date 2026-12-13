import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ROLES, type AffectedAreaDto } from '@repo/shared';
import { Button } from '@repo/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@repo/ui/components/table';
import { ErrorState } from '@repo/ui/composites/error-state';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { AreaFormDialog } from '@/components/area-form-dialog';
import { DisasterFormDialog } from '@/components/disaster-form-dialog';
import { PageHeader } from '@/components/page-header';
import { ReliefMap } from '@/components/relief-map';
import { StatTile } from '@/components/stat-tile';
import { DisasterStatusBadge, SeverityBadge } from '@/components/status-badge';
import { humanise } from '@/utils/humanise';
import { useAuth } from '@/contexts/auth-context';
import { useAsync } from '@/hooks/use-async';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';
import { campsApi } from '@/services/camps.service';
import { disastersApi } from '@/services/disasters.service';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });

export function DisasterDetailPage() {
  const { id = '' } = useParams();
  const { hasRole } = useAuth();
  const isAdmin = hasRole(ROLES.ADMIN);
  const {
    data: disaster,
    error,
    isLoading,
    reload,
  } = useAsync((s) => disastersApi.get(id, s), [id]);
  // The camps of this disaster, for the map (the API's page maximum is 100).
  const { data: camps } = useAsync(
    (s) => campsApi.list({ disasterId: id, page: 1, pageSize: 100 }, s),
    [id],
  );
  useDocumentTitle(disaster?.name ?? 'Disaster');

  const [editingDisaster, setEditingDisaster] = useState(false);
  // `null` = dialog closed, `'new'` = adding, otherwise the area being edited.
  const [areaDialog, setAreaDialog] = useState<AffectedAreaDto | 'new' | null>(null);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (isLoading && !disaster) return <LoadingState label="Loading disaster" />;
  if (!disaster) return null;

  return (
    <>
      <PageHeader
        title={disaster.name}
        description={
          <Link className="hover:underline" to={PATHS.disasters}>
            ← All disasters
          </Link>
        }
        actions={
          isAdmin ? (
            <Button
              variant="outline"
              onClick={() => {
                setEditingDisaster(true);
              }}
            >
              Edit disaster
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Affected areas" value={disaster.areas.length} />
        <StatTile
          label="People affected"
          value={disaster.areas
            .reduce((sum, a) => sum + (a.affectedPopulation ?? 0), 0)
            .toLocaleString()}
        />
        <StatTile label="Relief camps" value={camps?.meta.pagination.totalItems ?? '-'} />
      </div>

      <Card>
        <CardContent>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Type</dt>
              <dd>{humanise(disaster.type)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Severity</dt>
              <dd>
                <SeverityBadge severity={disaster.severity} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <DisasterStatusBadge status={disaster.status} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Dates</dt>
              <dd>
                {dateFormat.format(new Date(disaster.startDate))}
                {disaster.endDate
                  ? ` to ${dateFormat.format(new Date(disaster.endDate))}`
                  : ' (ongoing)'}
              </dd>
            </div>
            {disaster.description ? (
              <div className="sm:col-span-2 lg:col-span-4">
                <dt className="text-muted-foreground">Description</dt>
                <dd>{disaster.description}</dd>
              </div>
            ) : null}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Map</CardTitle>
        </CardHeader>
        <CardContent>
          <ReliefMap
            areas={disaster.areas.map((a) => ({
              id: a.id,
              name: a.name,
              latitude: a.latitude,
              longitude: a.longitude,
              radiusKm: a.radiusKm,
              detail: a.affectedPopulation ? `${a.affectedPopulation} people affected` : undefined,
            }))}
            camps={(camps?.data ?? []).map((c) => ({
              id: c.id,
              name: c.name,
              latitude: c.latitude,
              longitude: c.longitude,
              detail: `${c.currentOccupancy} of ${c.capacity} places used`,
              href: `${PATHS.camps}/${c.id}`,
            }))}
          />
        </CardContent>
      </Card>

      <Card className="py-0">
        <CardHeader className="flex flex-row items-center justify-between pt-4">
          <CardTitle>Affected areas</CardTitle>
          {isAdmin ? (
            <Button
              size="sm"
              onClick={() => {
                setAreaDialog('new');
              }}
            >
              Add area
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="px-0">
          {disaster.areas.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-muted-foreground">No affected areas yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Area</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Population</TableHead>
                  <TableHead>Location</TableHead>
                  {isAdmin ? <TableHead className="pr-4" /> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {disaster.areas.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="pl-4 font-medium">{a.name}</TableCell>
                    <TableCell>{a.district ?? '-'}</TableCell>
                    <TableCell>{a.state ?? '-'}</TableCell>
                    <TableCell>
                      <SeverityBadge severity={a.severity} />
                    </TableCell>
                    <TableCell>{a.affectedPopulation ?? '-'}</TableCell>
                    <TableCell>
                      {a.latitude}, {a.longitude}
                      {a.radiusKm ? ` · ${a.radiusKm} km` : ''}
                    </TableCell>
                    {isAdmin ? (
                      <TableCell className="pr-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAreaDialog(a);
                          }}
                        >
                          Edit
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {editingDisaster ? (
        <DisasterFormDialog
          disaster={disaster}
          onClose={() => {
            setEditingDisaster(false);
          }}
          onSaved={() => {
            setEditingDisaster(false);
            reload();
          }}
        />
      ) : null}
      {areaDialog ? (
        <AreaFormDialog
          disasterId={disaster.id}
          {...(areaDialog === 'new' ? {} : { area: areaDialog })}
          onClose={() => {
            setAreaDialog(null);
          }}
          onSaved={() => {
            setAreaDialog(null);
            reload();
          }}
        />
      ) : null}
    </>
  );
}

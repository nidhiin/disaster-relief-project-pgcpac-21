import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { ROLES } from '@repo/shared';
import { Button } from '@repo/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card';
import { ErrorState } from '@repo/ui/composites/error-state';
import { LoadingState } from '@repo/ui/composites/loading-state';
import { CampFormDialog } from '@/components/camp-form-dialog';
import { OccupancyBar } from '@/components/occupancy-bar';
import { OccupancyForm } from '@/components/occupancy-form';
import { PageHeader } from '@/components/page-header';
import { ReliefMap } from '@/components/relief-map';
import { CampStatusBadge } from '@/components/status-badge';
import { useAuth } from '@/contexts/auth-context';
import { useAsync } from '@/hooks/use-async';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { PATHS } from '@/routes/paths';
import { campsApi } from '@/services/camps.service';
import { getErrorMessage } from '@/utils/api-error';

export function CampDetailPage() {
  const { id = '' } = useParams();
  const { user, hasRole } = useAuth();
  const { data: camp, error, isLoading, reload } = useAsync((s) => campsApi.get(id, s), [id]);
  useDocumentTitle(camp?.name ?? 'Relief camp');
  const [editing, setEditing] = useState(false);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (isLoading && !camp) return <LoadingState label="Loading camp" />;
  if (!camp) return null;

  const isAdmin = hasRole(ROLES.ADMIN);
  const canUpdateOccupancy = isAdmin || user?.id === camp.managerId;

  async function toggleStatus() {
    if (!camp) return;
    try {
      await campsApi.update(camp.id, { status: camp.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' });
      toast.success('Camp status updated');
      reload();
    } catch (err) {
      toast.error('Could not change the status', { description: getErrorMessage(err) });
    }
  }

  return (
    <>
      <PageHeader
        title={camp.name}
        description={
          <Link className="hover:underline" to={PATHS.camps}>
            ← All camps
          </Link>
        }
        actions={
          isAdmin ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(true);
                }}
              >
                Edit camp
              </Button>
              <Button variant="outline" onClick={toggleStatus}>
                {camp.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
              </Button>
            </>
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Disaster</dt>
                <dd>
                  <Link className="hover:underline" to={`${PATHS.disasters}/${camp.disasterId}`}>
                    {camp.disasterName}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Affected area</dt>
                <dd>{camp.areaName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Manager</dt>
                <dd>{camp.managerName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Contact number</dt>
                <dd>{camp.contactNumber}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Address</dt>
                <dd>{camp.address}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Location</dt>
                <dd>
                  {camp.latitude}, {camp.longitude}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <CampStatusBadge status={camp.status} />
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Occupancy</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <p className="text-sm">
              <span className="text-2xl font-semibold">{camp.currentOccupancy}</span> of{' '}
              {camp.capacity} places used · {camp.availablePlaces} free
            </p>
            <OccupancyBar used={camp.currentOccupancy} capacity={camp.capacity} />
            {canUpdateOccupancy ? <OccupancyForm camp={camp} onSaved={reload} /> : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Map</CardTitle>
        </CardHeader>
        <CardContent>
          <ReliefMap
            camps={[
              {
                id: camp.id,
                name: camp.name,
                latitude: camp.latitude,
                longitude: camp.longitude,
                detail: `${camp.currentOccupancy} of ${camp.capacity} places used`,
              },
            ]}
          />
        </CardContent>
      </Card>

      {editing ? (
        <CampFormDialog
          camp={camp}
          onClose={() => {
            setEditing(false);
          }}
          onSaved={() => {
            setEditing(false);
            reload();
          }}
        />
      ) : null}
    </>
  );
}

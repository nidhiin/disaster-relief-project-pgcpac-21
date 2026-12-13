import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { CAMP_STATUSES, type CampDto } from '@repo/shared';
import { createCampSchema, updateCampSchema } from '@repo/validation';
import { Button } from '@repo/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import { FieldGroup } from '@repo/ui/components/field';
import { SelectField, TextField } from '@/components/form/form-fields';
import { LocationPicker } from '@/components/location-picker';
import { useAsync } from '@/hooks/use-async';
import { campsApi } from '@/services/camps.service';
import { disastersApi } from '@/services/disasters.service';
import { usersApi } from '@/services/users.service';
import { applyServerFieldErrors } from '@/utils/form-errors';
import { formatCoordinate } from '@/utils/coordinates';
import { schemaResolver, toNumber } from '@/utils/form-resolver';

interface Values {
  disasterId: string; // only used to pick the area, never sent to the API
  areaId: string;
  managerId: string;
  name: string;
  address: string;
  latitude: string;
  longitude: string;
  capacity: string;
  contactNumber: string;
  status: string;
}

interface Props {
  /** Leave out to register a new camp. */
  camp?: CampDto;
  onClose: () => void;
  onSaved: () => void;
}

/** Register a camp (admin picks the area and the manager), or edit one. */
export function CampFormDialog({ camp, onClose, onSaved }: Props) {
  const toPayload = (v: Values) => ({
    areaId: v.areaId,
    managerId: v.managerId,
    name: v.name.trim(),
    address: v.address.trim(),
    latitude: toNumber(v.latitude),
    longitude: toNumber(v.longitude),
    capacity: toNumber(v.capacity),
    contactNumber: v.contactNumber.trim(),
    ...(camp ? { status: v.status } : {}),
  });

  const form = useForm<Values>({
    resolver: schemaResolver(camp ? updateCampSchema : createCampSchema, toPayload),
    defaultValues: {
      disasterId: camp?.disasterId ?? '',
      areaId: camp?.areaId ?? '',
      managerId: camp?.managerId ?? '',
      name: camp?.name ?? '',
      address: camp?.address ?? '',
      latitude: camp ? String(camp.latitude) : '',
      longitude: camp ? String(camp.longitude) : '',
      capacity: camp ? String(camp.capacity) : '',
      contactNumber: camp?.contactNumber ?? '',
      status: camp?.status ?? 'ACTIVE',
    },
  });

  const disasterId = useWatch({ control: form.control, name: 'disasterId' });

  // Choosing another disaster clears the area, because areas belong to a disaster.
  const previousDisasterId = useRef(disasterId);
  useEffect(() => {
    if (previousDisasterId.current === disasterId) return;
    previousDisasterId.current = disasterId;
    form.setValue('areaId', '');
  }, [disasterId, form]);

  const disasters = useAsync((s) => disastersApi.list({ page: 1, pageSize: 100 }, s), []);
  const areas = useAsync(
    async (s) => (disasterId ? (await disastersApi.get(disasterId, s)).areas : []),
    [disasterId],
  );
  const managers = useAsync(
    (s) => usersApi.list({ page: 1, pageSize: 100, role: 'CAMP_MANAGER' }, s),
    [],
  );

  const [areaId, latitude, longitude] = useWatch({
    control: form.control,
    name: ['areaId', 'latitude', 'longitude'],
  });
  // Until a location is chosen, show the map around the selected area.
  const area = areas.data?.find((a) => a.id === areaId);
  const mapCenter: [number, number] | undefined = area
    ? [area.latitude, area.longitude]
    : undefined;
  // Fill both fields from the map and clear any old error on them.
  const setLocation = (lat: number, lng: number) => {
    const options = { shouldValidate: true, shouldDirty: true };
    form.setValue('latitude', formatCoordinate(lat), options);
    form.setValue('longitude', formatCoordinate(lng), options);
  };

  const save = form.handleSubmit(async (values) => {
    try {
      const payload = toPayload(values) as Parameters<typeof campsApi.create>[0];
      if (camp) await campsApi.update(camp.id, payload);
      else await campsApi.create(payload);
      toast.success(camp ? 'Camp updated' : 'Camp registered');
      onSaved();
    } catch (error) {
      const { error: normalized, matched } = applyServerFieldErrors(form, error);
      if (!matched) toast.error('Could not save the camp', { description: normalized.message });
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{camp ? 'Edit camp' : 'Register a relief camp'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} noValidate>
          <FieldGroup>
            <TextField control={form.control} name="name" label="Camp name" />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                control={form.control}
                name="disasterId"
                label="Disaster"
                options={(disasters.data?.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
              />
              <SelectField
                control={form.control}
                name="areaId"
                label="Affected area"
                options={(areas.data ?? []).map((a) => ({ value: a.id, label: a.name }))}
              />
            </div>
            <SelectField
              control={form.control}
              name="managerId"
              label="Camp manager"
              options={(managers.data?.data ?? []).map((u) => ({
                value: u.id,
                label: `${u.name} (${u.email})`,
              }))}
            />
            <TextField control={form.control} name="address" label="Address" />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                control={form.control}
                name="latitude"
                label="Latitude"
                inputMode="decimal"
              />
              <TextField
                control={form.control}
                name="longitude"
                label="Longitude"
                inputMode="decimal"
              />
            </div>
            <LocationPicker
              kind="camp"
              latitude={latitude}
              longitude={longitude}
              center={mapCenter}
              onChange={setLocation}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                control={form.control}
                name="capacity"
                label="Capacity"
                inputMode="numeric"
              />
              <TextField control={form.control} name="contactNumber" label="Contact number" />
            </div>
            {camp ? (
              <SelectField
                control={form.control}
                name="status"
                label="Status"
                options={CAMP_STATUSES.map((v) => ({ value: v, label: v }))}
              />
            ) : null}
          </FieldGroup>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

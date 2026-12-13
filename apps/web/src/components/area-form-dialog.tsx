import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { SEVERITIES, type AffectedAreaDto } from '@repo/shared';
import { createAreaSchema, updateAreaSchema } from '@repo/validation';
import { Button } from '@repo/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import { FieldGroup } from '@repo/ui/components/field';
import { SelectField, TextareaField, TextField } from '@/components/form/form-fields';
import { LocationPicker } from '@/components/location-picker';
import { disastersApi } from '@/services/disasters.service';
import { applyServerFieldErrors } from '@/utils/form-errors';
import { formatCoordinate } from '@/utils/coordinates';
import { blank, schemaResolver, toNumber } from '@/utils/form-resolver';

interface Values {
  name: string;
  district: string;
  state: string;
  latitude: string;
  longitude: string;
  severity: string;
  affectedPopulation: string;
  radiusKm: string;
  description: string;
}

interface Props {
  disasterId: string;
  /** Leave out to add a new area. */
  area?: AffectedAreaDto;
  onClose: () => void;
  onSaved: () => void;
}

/** Add an affected area to a disaster, or edit one. */
export function AreaFormDialog({ disasterId, area, onClose, onSaved }: Props) {
  const toPayload = (v: Values) => ({
    name: v.name.trim(),
    district: blank(v.district),
    state: blank(v.state),
    latitude: toNumber(v.latitude),
    longitude: toNumber(v.longitude),
    severity: blank(v.severity),
    affectedPopulation: toNumber(v.affectedPopulation),
    radiusKm: toNumber(v.radiusKm),
    description: blank(v.description),
  });

  const form = useForm<Values>({
    resolver: schemaResolver(area ? updateAreaSchema : createAreaSchema, toPayload),
    defaultValues: {
      name: area?.name ?? '',
      district: area?.district ?? '',
      state: area?.state ?? '',
      latitude: area ? String(area.latitude) : '',
      longitude: area ? String(area.longitude) : '',
      severity: area?.severity ?? '',
      affectedPopulation: area?.affectedPopulation?.toString() ?? '',
      radiusKm: area?.radiusKm?.toString() ?? '',
      description: area?.description ?? '',
    },
  });

  const [latitude, longitude, radiusKm] = useWatch({
    control: form.control,
    name: ['latitude', 'longitude', 'radiusKm'],
  });
  // Fill both fields from the map and clear any old error on them.
  const setLocation = (lat: number, lng: number) => {
    const options = { shouldValidate: true, shouldDirty: true };
    form.setValue('latitude', formatCoordinate(lat), options);
    form.setValue('longitude', formatCoordinate(lng), options);
  };

  const save = form.handleSubmit(async (values) => {
    try {
      const payload = toPayload(values) as Parameters<typeof disastersApi.createArea>[1];
      if (area) await disastersApi.updateArea(area.id, payload);
      else await disastersApi.createArea(disasterId, payload);
      toast.success(area ? 'Area updated' : 'Area added');
      onSaved();
    } catch (error) {
      const { error: normalized, matched } = applyServerFieldErrors(form, error);
      if (!matched) toast.error('Could not save the area', { description: normalized.message });
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{area ? 'Edit affected area' : 'Add an affected area'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} noValidate>
          <FieldGroup>
            <TextField control={form.control} name="name" label="Name" />
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField control={form.control} name="district" label="District" />
              <TextField control={form.control} name="state" label="State" />
            </div>
            <div className="grid gap-5 sm:grid-cols-3">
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
              <TextField
                control={form.control}
                name="radiusKm"
                label="Radius (km, optional)"
                inputMode="decimal"
              />
            </div>
            <LocationPicker
              kind="area"
              latitude={latitude}
              longitude={longitude}
              radiusKm={radiusKm}
              onChange={setLocation}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField
                control={form.control}
                name="severity"
                label="Severity"
                options={SEVERITIES.map((v) => ({ value: v, label: v }))}
              />
              <TextField
                control={form.control}
                name="affectedPopulation"
                label="Affected population"
                inputMode="numeric"
              />
            </div>
            <TextareaField control={form.control} name="description" label="Description" />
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

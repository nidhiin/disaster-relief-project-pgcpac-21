import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { DISASTER_STATUSES, DISASTER_TYPES, SEVERITIES, type DisasterDto } from '@repo/shared';
import { createDisasterSchema, updateDisasterSchema } from '@repo/validation';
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
import { disastersApi } from '@/services/disasters.service';
import { applyServerFieldErrors } from '@/utils/form-errors';
import { blank, schemaResolver } from '@/utils/form-resolver';

interface Values {
  name: string;
  type: string;
  severity: string;
  description: string;
  startDate: string;
  endDate: string;
  status: string;
}

const options = (values: readonly string[]) => values.map((v) => ({ value: v, label: v }));

interface Props {
  /** Leave out to register a new disaster. */
  disaster?: DisasterDto;
  onClose: () => void;
  onSaved: () => void;
}

/** Register a new disaster, or edit one (editing also lets you change the status). */
export function DisasterFormDialog({ disaster, onClose, onSaved }: Props) {
  const editing = Boolean(disaster);

  const toPayload = (v: Values) => ({
    name: v.name.trim(),
    type: v.type,
    severity: blank(v.severity),
    description: blank(v.description),
    startDate: blank(v.startDate),
    endDate: blank(v.endDate),
    ...(editing ? { status: v.status } : {}),
  });

  const form = useForm<Values>({
    resolver: schemaResolver(editing ? updateDisasterSchema : createDisasterSchema, toPayload),
    defaultValues: {
      name: disaster?.name ?? '',
      type: disaster?.type ?? 'FLOOD',
      severity: disaster?.severity ?? '',
      description: disaster?.description ?? '',
      startDate: disaster?.startDate.slice(0, 10) ?? '',
      endDate: disaster?.endDate?.slice(0, 10) ?? '',
      status: disaster?.status ?? 'ACTIVE',
    },
  });

  const save = form.handleSubmit(async (values) => {
    try {
      // The resolver already checked these values against the shared schema.
      const payload = toPayload(values) as Parameters<typeof disastersApi.create>[0];
      if (disaster) await disastersApi.update(disaster.id, payload);
      else await disastersApi.create(payload);
      toast.success(editing ? 'Disaster updated' : 'Disaster registered');
      onSaved();
    } catch (error) {
      const { error: normalized, matched } = applyServerFieldErrors(form, error);
      if (!matched) toast.error('Could not save the disaster', { description: normalized.message });
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit disaster' : 'Register a disaster'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={save} noValidate>
          <FieldGroup>
            <TextField control={form.control} name="name" label="Name" />
            <SelectField
              control={form.control}
              name="type"
              label="Type"
              options={options(DISASTER_TYPES)}
            />
            <SelectField
              control={form.control}
              name="severity"
              label="Severity"
              options={options(SEVERITIES)}
            />
            <TextareaField control={form.control} name="description" label="Description" />
            <TextField control={form.control} name="startDate" label="Start date" type="date" />
            <TextField control={form.control} name="endDate" label="End date" type="date" />
            {editing ? (
              <SelectField
                control={form.control}
                name="status"
                label="Status"
                options={options(DISASTER_STATUSES)}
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

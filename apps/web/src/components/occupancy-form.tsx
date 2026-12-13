import { useState } from 'react';
import { toast } from 'sonner';
import type { CampDto } from '@repo/shared';
import { updateOccupancySchema } from '@repo/validation';
import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { campsApi } from '@/services/camps.service';
import { getErrorMessage } from '@/utils/api-error';

/** Small form to update how many people are in a camp right now. */
export function OccupancyForm({ camp, onSaved }: { camp: CampDto; onSaved: () => void }) {
  const [value, setValue] = useState(String(camp.currentOccupancy));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = updateOccupancySchema.safeParse({ currentOccupancy: Number(value) });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid number');
      return;
    }
    setSaving(true);
    try {
      await campsApi.setOccupancy(camp.id, parsed.data.currentOccupancy);
      toast.success('Occupancy updated');
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
      <Label htmlFor="occupancy">Current occupancy</Label>
      <div className="flex items-center gap-2">
        <Input
          id="occupancy"
          type="number"
          className="w-32"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
          }}
        />
        <span className="text-sm text-muted-foreground">of {camp.capacity}</span>
        <Button type="submit" disabled={saving}>
          Update
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </form>
  );
}

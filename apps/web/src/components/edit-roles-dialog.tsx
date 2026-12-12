import { useState } from 'react';
import { toast } from 'sonner';
import { ALL_ROLES, type Role, type UserDto } from '@repo/shared';
import { Button } from '@repo/ui/components/button';
import { Checkbox } from '@repo/ui/components/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import { Label } from '@repo/ui/components/label';
import { usersApi } from '@/services/users.service';
import { getErrorMessage } from '@/utils/api-error';

interface EditRolesDialogProps {
  user: UserDto;
  onClose: () => void;
  /** Called after the roles are saved, so the page can reload its list. */
  onSaved: () => void;
}

/** Lets an admin pick the roles of one user. */
export function EditRolesDialog({ user, onClose, onSaved }: EditRolesDialogProps) {
  const [selected, setSelected] = useState<Role[]>(user.roles);
  const [saving, setSaving] = useState(false);

  function toggle(role: Role, checked: boolean) {
    setSelected(checked ? [...selected, role] : selected.filter((r) => r !== role));
  }

  async function save() {
    setSaving(true);
    try {
      // Keep the roles in the same order as ALL_ROLES.
      const roles = ALL_ROLES.filter((role) => selected.includes(role));
      await usersApi.setRoles(user.id, roles);
      toast.success('Roles updated');
      onSaved();
    } catch (error) {
      toast.error('Could not update roles', { description: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit roles</DialogTitle>
          <DialogDescription>
            {user.name} ({user.email}). The change applies the next time they sign in or their
            session refreshes.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {ALL_ROLES.map((role) => (
            <div key={role} className="flex items-center gap-2">
              <Checkbox
                id={`role-${role}`}
                checked={selected.includes(role)}
                onCheckedChange={(checked) => toggle(role, checked === true)}
              />
              <Label htmlFor={`role-${role}`}>{role}</Label>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={selected.length === 0 || saving}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

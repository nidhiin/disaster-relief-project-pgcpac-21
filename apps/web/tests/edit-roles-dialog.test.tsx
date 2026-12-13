import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserDto } from '@repo/shared';
import { EditRolesDialog } from '@/components/edit-roles-dialog';
import { usersApi } from '@/services/users.service';

vi.mock('@/services/users.service', () => ({ usersApi: { setRoles: vi.fn() } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const user: UserDto = {
  id: 'u1',
  name: 'Asha',
  email: 'asha@example.com',
  roles: ['CITIZEN'],
  isActive: true,
  createdAt: '',
  updatedAt: '',
};

describe('EditRolesDialog', () => {
  beforeEach(() => vi.mocked(usersApi.setRoles).mockReset());

  it('saves the selected roles and reports success', async () => {
    vi.mocked(usersApi.setRoles).mockResolvedValue({
      ...user,
      roles: ['CITIZEN', 'CAMP_MANAGER'],
    });
    const onSaved = vi.fn();
    render(<EditRolesDialog user={user} onClose={vi.fn()} onSaved={onSaved} />);

    await userEvent.click(screen.getByRole('checkbox', { name: 'CAMP_MANAGER' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(usersApi.setRoles).toHaveBeenCalledWith('u1', ['CAMP_MANAGER', 'CITIZEN']);
  });

  it('disables Save when no role is ticked', async () => {
    render(<EditRolesDialog user={user} onClose={vi.fn()} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'CITIZEN' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('keeps the dialog open and shows an error when saving fails', async () => {
    vi.mocked(usersApi.setRoles).mockRejectedValueOnce(new Error('boom'));
    const onSaved = vi.fn();
    render(<EditRolesDialog user={user} onClose={vi.fn()} onSaved={onSaved} />);

    await userEvent.click(screen.getByRole('checkbox', { name: 'VOLUNTEER' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(onSaved).not.toHaveBeenCalled();
  });
});

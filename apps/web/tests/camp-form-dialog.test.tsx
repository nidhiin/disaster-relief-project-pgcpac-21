import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CampFormDialog } from '@/components/camp-form-dialog';
import { disastersApi } from '@/services/disasters.service';
import { usersApi } from '@/services/users.service';

vi.mock('@/services/users.service', () => ({ usersApi: { list: vi.fn() } }));
vi.mock('@/services/disasters.service', () => ({ disastersApi: { list: vi.fn(), get: vi.fn() } }));
vi.mock('@/services/camps.service', () => ({ campsApi: { create: vi.fn(), update: vi.fn() } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const emptyPage = { success: true, data: [], meta: { pagination: {} } };

describe('CampFormDialog', () => {
  beforeEach(() => {
    vi.mocked(usersApi.list).mockResolvedValue(emptyPage as never);
    vi.mocked(disastersApi.list).mockResolvedValue(emptyPage as never);
  });

  it('asks only for users with the CAMP_MANAGER role when choosing a manager', async () => {
    render(<CampFormDialog onClose={vi.fn()} onSaved={vi.fn()} />);
    await waitFor(() => expect(usersApi.list).toHaveBeenCalled());
    expect(vi.mocked(usersApi.list).mock.calls[0]?.[0]).toMatchObject({ role: 'CAMP_MANAGER' });
  });

  it('loads the disasters for the area drop-down', async () => {
    render(<CampFormDialog onClose={vi.fn()} onSaved={vi.fn()} />);
    await waitFor(() => expect(disastersApi.list).toHaveBeenCalled());
  });
});

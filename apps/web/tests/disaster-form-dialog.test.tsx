import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DisasterDto } from '@repo/shared';
import { DisasterFormDialog } from '@/components/disaster-form-dialog';
import { disastersApi } from '@/services/disasters.service';

vi.mock('@/services/disasters.service', () => ({
  disastersApi: { create: vi.fn(), update: vi.fn() },
}));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const saved: DisasterDto = {
  id: 'd1',
  name: 'Kerala floods',
  type: 'FLOOD',
  description: null,
  severity: null,
  startDate: '2026-08-01T00:00:00.000Z',
  endDate: null,
  status: 'ACTIVE',
  createdById: 'u1',
  createdAt: '',
  updatedAt: '',
};

describe('DisasterFormDialog', () => {
  beforeEach(() => {
    vi.mocked(disastersApi.create).mockReset();
    vi.mocked(disastersApi.update).mockReset();
  });

  it('sends the entered values when creating a disaster', async () => {
    vi.mocked(disastersApi.create).mockResolvedValue(saved);
    const onSaved = vi.fn();
    render(<DisasterFormDialog onClose={vi.fn()} onSaved={onSaved} />);

    await userEvent.type(screen.getByLabelText('Name'), 'Kerala floods');
    await userEvent.type(screen.getByLabelText('Start date'), '2026-08-01');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(disastersApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Kerala floods', type: 'FLOOD', startDate: '2026-08-01' }),
    );
  });

  it('shows a message and does not call the API when the name is empty', async () => {
    render(<DisasterFormDialog onClose={vi.fn()} onSaved={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(disastersApi.create).not.toHaveBeenCalled();
  });

  it('updates an existing disaster', async () => {
    vi.mocked(disastersApi.update).mockResolvedValue(saved);
    const onSaved = vi.fn();
    render(<DisasterFormDialog disaster={saved} onClose={vi.fn()} onSaved={onSaved} />);

    await userEvent.clear(screen.getByLabelText('Name'));
    await userEvent.type(screen.getByLabelText('Name'), 'Kerala floods 2026');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(disastersApi.update).toHaveBeenCalledWith(
      'd1',
      expect.objectContaining({ name: 'Kerala floods 2026', status: 'ACTIVE' }),
    );
  });
});

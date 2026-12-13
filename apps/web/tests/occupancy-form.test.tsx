import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CampDto } from '@repo/shared';
import { OccupancyForm } from '@/components/occupancy-form';
import { campsApi } from '@/services/camps.service';

vi.mock('@/services/camps.service', () => ({ campsApi: { setOccupancy: vi.fn() } }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const camp = { id: 'c1', capacity: 100, currentOccupancy: 20 } as CampDto;

describe('OccupancyForm', () => {
  beforeEach(() => vi.mocked(campsApi.setOccupancy).mockReset());

  async function enter(value: string) {
    const input = screen.getByLabelText('Current occupancy');
    await userEvent.clear(input);
    await userEvent.type(input, value);
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
  }

  it('sends the new number', async () => {
    vi.mocked(campsApi.setOccupancy).mockResolvedValue({ ...camp, currentOccupancy: 45 });
    const onSaved = vi.fn();
    render(<OccupancyForm camp={camp} onSaved={onSaved} />);
    await enter('45');
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(campsApi.setOccupancy).toHaveBeenCalledWith('c1', 45);
  });

  it('does not call the API for a negative number', async () => {
    render(<OccupancyForm camp={camp} onSaved={vi.fn()} />);
    await enter('-3');
    expect(await screen.findByText('Occupancy cannot be negative')).toBeInTheDocument();
    expect(campsApi.setOccupancy).not.toHaveBeenCalled();
  });

  it('shows the server message when the API rejects the value', async () => {
    vi.mocked(campsApi.setOccupancy).mockRejectedValueOnce(new Error('Occupancy is too high'));
    const onSaved = vi.fn();
    render(<OccupancyForm camp={camp} onSaved={onSaved} />);
    await enter('500');
    expect(await screen.findByText('Occupancy is too high')).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });
});

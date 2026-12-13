import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ReliefMap } from '@/components/relief-map';

const show = (props: Parameters<typeof ReliefMap>[0]) =>
  render(
    <MemoryRouter>
      <ReliefMap {...props} />
    </MemoryRouter>,
  ).container;

describe('ReliefMap', () => {
  it('shows the map and the OpenStreetMap credit with nothing to show', () => {
    const map = show({});
    expect(map.querySelector('.leaflet-container')).not.toBeNull();
    expect(map.textContent).toContain('OpenStreetMap contributors');
    expect(map.querySelectorAll('.relief-pin-camp, .relief-pin-area')).toHaveLength(0);
  });

  it('draws one pin per camp and per area', () => {
    const map = show({
      camps: [
        { id: 'c1', name: 'Hall', latitude: 10.1, longitude: 76.3 },
        { id: 'c2', name: 'School', latitude: 10.2, longitude: 76.4 },
      ],
      areas: [{ id: 'a1', name: 'Riverside', latitude: 10.15, longitude: 76.35, radiusKm: null }],
    });
    expect(map.querySelectorAll('.relief-pin-camp')).toHaveLength(2);
    expect(map.querySelectorAll('.relief-pin-area')).toHaveLength(1);
  });

  it('draws a circle only for an area that has a radius', () => {
    const withRadius = show({
      areas: [{ id: 'a1', name: 'Riverside', latitude: 10.1, longitude: 76.3, radiusKm: 4 }],
    });
    expect(withRadius.querySelectorAll('.leaflet-overlay-pane path')).toHaveLength(1);

    const without = show({
      areas: [{ id: 'a1', name: 'Riverside', latitude: 10.1, longitude: 76.3, radiusKm: null }],
    });
    expect(without.querySelectorAll('.leaflet-overlay-pane path')).toHaveLength(0);
  });

  it('skips an item without valid coordinates', () => {
    const map = show({
      camps: [{ id: 'c1', name: 'Broken', latitude: Number.NaN, longitude: 76.3 }],
    });
    expect(map.querySelectorAll('.relief-pin-camp')).toHaveLength(0);
  });
});

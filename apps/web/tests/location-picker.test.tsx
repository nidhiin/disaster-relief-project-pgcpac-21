import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocationPicker } from '@/components/location-picker';

describe('LocationPicker', () => {
  it('shows the map and the OpenStreetMap attribution when the fields are empty', () => {
    const { container } = render(<LocationPicker latitude="" longitude="" onChange={vi.fn()} />);
    expect(container.querySelector('.leaflet-container')).not.toBeNull();
    expect(container.textContent).toContain('OpenStreetMap contributors');
    expect(container.querySelector('.location-pin')).toBeNull();
  });

  it('shows a marker for valid coordinates', () => {
    const { container } = render(
      <LocationPicker latitude="10.5" longitude="76.2" onChange={vi.fn()} />,
    );
    expect(container.querySelector('.location-pin')).not.toBeNull();
  });

  it('does not crash on half-typed coordinates', () => {
    const { container } = render(
      <LocationPicker latitude="abc" longitude="76.2" onChange={vi.fn()} />,
    );
    expect(container.querySelector('.leaflet-container')).not.toBeNull();
    expect(container.querySelector('.location-pin')).toBeNull();
  });
});

describe('LocationPicker: use my location', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fills the location from the browser position', () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({ coords: { latitude: 10.5, longitude: 76.2 } } as GeolocationPosition);
    });
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });
    const onChange = vi.fn();
    render(<LocationPicker latitude="" longitude="" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));

    expect(onChange).toHaveBeenCalledWith(10.5, 76.2);
  });

  it('explains when location access is denied', () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, failure: PositionErrorCallback) => {
        failure({ code: 1 } as GeolocationPositionError);
      },
    );
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition } });
    const onChange = vi.fn();
    render(<LocationPicker latitude="" longitude="" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));

    expect(screen.getByText(/Location access was denied/)).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("explains when the browser can't share its location", () => {
    vi.stubGlobal('navigator', {});
    render(<LocationPicker latitude="" longitude="" onChange={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));

    expect(screen.getByText(/Your browser can't share its location/)).toBeTruthy();
  });
});

describe('LocationPicker: radius circle', () => {
  const circles = (radiusKm: string) =>
    render(
      <LocationPicker latitude="10.5" longitude="76.2" radiusKm={radiusKm} onChange={vi.fn()} />,
    ).container.querySelectorAll('.leaflet-overlay-pane path').length;

  it('draws a circle for a valid radius', () => {
    expect(circles('5')).toBe(1);
  });

  it.each(['', '0', '-2', 'abc'])('draws no circle for radius %j', (radiusKm) => {
    expect(circles(radiusKm)).toBe(0);
  });
});

describe('LocationPicker: colour code', () => {
  const pinColor = (kind?: 'camp' | 'area') => {
    const { container } = render(
      <LocationPicker kind={kind} latitude="10.5" longitude="76.2" onChange={vi.fn()} />,
    );
    return (container.querySelector('.location-pin div') as HTMLElement).style.background;
  };

  it('is green for a camp and orange for an area', () => {
    expect(pinColor('camp')).toContain('rgb(22, 163, 74)');
    expect(pinColor('area')).toContain('rgb(234, 88, 12)');
  });

  it('is orange when no kind is given', () => {
    expect(pinColor()).toContain('rgb(234, 88, 12)');
  });
});

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Button } from '@repo/ui/components/button';
import { formatCoordinate, parseCoordinates } from '@/utils/coordinates';
import { MAP_COLORS, type MapKind } from '@/utils/map-colors';

// Centre of India, used until the user has chosen a place.
const DEFAULT_CENTER: [number, number] = [22.5, 79];

// A simple round pin in the colour of what is being placed. A divIcon needs no image files,
// which Leaflet's default icons do.
const makePin = (color: string) =>
  L.divIcon({
    className: 'location-pin',
    html: `<div style="width:20px;height:20px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
const pins = { camp: makePin(MAP_COLORS.camp), area: makePin(MAP_COLORS.area) };

const round = (value: number) => Number(formatCoordinate(value));

// The box around a circle: 1 degree of latitude is about 111.32 km, and longitude degrees shrink with latitude.
function circleBounds([lat, lng]: [number, number], radiusKm: number) {
  const dLat = radiusKm / 111.32;
  const dLng = radiusKm / (111.32 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return L.latLngBounds([lat - dLat, lng - dLng], [lat + dLat, lng + dLng]);
}

function ClickToPick({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (event) => onPick(event.latlng.lat, event.latlng.lng) });
  return null;
}

function KeepMarkerInView({
  position,
  radiusKm,
  center,
}: {
  position: [number, number] | null;
  radiusKm: number | null;
  center: [number, number] | undefined;
}) {
  const map = useMap();
  // The map usually opens inside a dialog that is still animating, so measure it again.
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => {
      clearTimeout(timer);
    };
  }, [map]);
  // With no pin yet, follow `center` (for a camp: the area chosen in the form).
  const [centerLat, centerLng] = center ?? [];
  const hasPosition = position !== null;
  useEffect(() => {
    if (!hasPosition && centerLat !== undefined && centerLng !== undefined) {
      map.setView([centerLat, centerLng], 13);
    }
  }, [map, hasPosition, centerLat, centerLng]);
  // When the pin (or the whole circle) is outside the view, move or zoom the map to show it.
  useEffect(() => {
    if (!position) return;
    if (radiusKm) {
      const bounds = circleBounds(position, radiusKm);
      if (!map.getBounds().contains(bounds)) map.fitBounds(bounds);
    } else if (!map.getBounds().contains(position)) {
      map.setView(position, Math.max(map.getZoom(), 13));
    }
  }, [map, position, radiusKm]);
  return null;
}

const LOCATION_ERRORS: Record<number, string> = {
  1: 'Location access was denied. Allow it in the browser, or click the map instead.',
  2: "Your location isn't available right now. Click the map instead.",
  3: 'Finding your location took too long. Try again, or click the map.',
};

interface LocationPickerProps {
  /** What is being placed: sets the pin colour (camps green, areas orange). */
  kind?: MapKind;
  /** Current form values (text). The marker only shows when both are valid. */
  latitude: string;
  longitude: string;
  /** Radius in km (form text). A circle is drawn when it is a positive number. */
  radiusKm?: string | undefined;
  /** Where to centre the map while there is no valid location. */
  center?: [number, number] | undefined;
  onChange: (latitude: number, longitude: number) => void;
}

/** A small map: click it, or drag the pin, to fill in latitude and longitude. */
export function LocationPicker({
  kind = 'area',
  latitude,
  longitude,
  radiusKm,
  center,
  onChange,
}: LocationPickerProps) {
  const position = parseCoordinates(latitude, longitude);
  const radius = Number(radiusKm);
  const validRadius = radiusKm?.trim() && Number.isFinite(radius) && radius > 0 ? radius : null;
  const start = position ?? center ?? DEFAULT_CENTER;
  const pick = (lat: number, lng: number) => {
    onChange(round(lat), round(lng));
  };
  const [locationError, setLocationError] = useState('');

  const findMyLocation = () => {
    setLocationError('');
    if (!('geolocation' in navigator)) {
      setLocationError("Your browser can't share its location. Click the map instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (result) => {
        pick(result.coords.latitude, result.coords.longitude);
      },
      (error) => {
        setLocationError(LOCATION_ERRORS[error.code] ?? LOCATION_ERRORS[2] ?? '');
      },
      { timeout: 10000 },
    );
  };

  return (
    <div className="space-y-2">
      <div className="isolate overflow-hidden rounded-lg border">
        <MapContainer
          center={start}
          zoom={position || center ? 13 : 5}
          style={{ height: 240 }}
          aria-label="Map: click to choose the location"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPick onPick={pick} />
          <KeepMarkerInView position={position} radiusKm={validRadius} center={center} />
          {position && validRadius ? (
            <Circle
              center={position}
              radius={validRadius * 1000}
              pathOptions={{ color: MAP_COLORS[kind] }}
              interactive={false}
            />
          ) : null}
          {position ? (
            <Marker
              position={position}
              icon={pins[kind]}
              draggable
              eventHandlers={{
                dragend: (event) => {
                  const { lat, lng } = (event.target as L.Marker).getLatLng();
                  pick(lat, lng);
                },
              }}
            />
          ) : null}
        </MapContainer>
      </div>
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={findMyLocation}>
          Use my location
        </Button>
        {locationError ? (
          <p role="alert" className="text-xs text-destructive">
            {locationError}
          </p>
        ) : null}
      </div>
    </div>
  );
}

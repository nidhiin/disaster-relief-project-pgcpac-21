import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Fragment, useEffect } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router';
import { MAP_COLORS, type MapKind } from '@/utils/map-colors';

export interface MapCamp {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** A line under the name in the popup, e.g. "45 / 150 places used". */
  detail?: string;
  /** Where the popup link goes. */
  href?: string;
}

export interface MapArea {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number | null;
  detail?: string;
}

// Centre of India, used when there is nothing to show yet.
const DEFAULT_CENTER: [number, number] = [22.5, 79];

// Round pins from divIcon, so no image files are needed.
const makePin = (kind: MapKind, color: string) =>
  L.divIcon({
    className: `relief-pin-${kind}`,
    html: `<div style="width:18px;height:18px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
const campPin = makePin('camp', MAP_COLORS.camp);
const areaPin = makePin('area', MAP_COLORS.area);

const isValid = (item: { latitude: number; longitude: number }) =>
  Number.isFinite(item.latitude) && Number.isFinite(item.longitude);

// The box around a circle: 1 degree of latitude is about 111.32 km, and longitude degrees shrink with latitude.
function circleBounds(lat: number, lng: number, radiusKm: number) {
  const dLat = radiusKm / 111.32;
  const dLng = radiusKm / (111.32 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return [
    [lat - dLat, lng - dLng],
    [lat + dLat, lng + dLng],
  ] as [number, number][];
}

/** Zooms to street level for one place, or fits the view to all of them (and area circles). */
function FitToItems({ camps, areas }: { camps: MapCamp[]; areas: MapArea[] }) {
  const map = useMap();
  const points: [number, number][] = camps.map((c) => [c.latitude, c.longitude]);
  for (const a of areas) {
    if (a.radiusKm) points.push(...circleBounds(a.latitude, a.longitude, a.radiusKm));
    else points.push([a.latitude, a.longitude]);
  }
  const single = camps.length + areas.length === 1 && !areas[0]?.radiusKm;
  // Only refit when the places really change, not on every render.
  const key = JSON.stringify([points, single]);

  useEffect(() => {
    if (points.length === 0) return;
    // Measure the map first: it may have been laid out after the map was created.
    map.invalidateSize();
    if (single) map.setView(points[0] as [number, number], 13);
    else map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for `points`
  }, [map, key]);
  return null;
}

interface ReliefMapProps {
  camps?: MapCamp[];
  areas?: MapArea[];
}

/** A read-only map of saved camps and affected areas. Click a pin for its details. */
export function ReliefMap({ camps = [], areas = [] }: ReliefMapProps) {
  const validCamps = camps.filter(isValid);
  const validAreas = areas.filter(isValid);

  return (
    <div className="isolate overflow-hidden rounded-lg border">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={5}
        style={{ height: 320 }}
        aria-label="Map of camps and affected areas"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToItems camps={validCamps} areas={validAreas} />
        {validAreas.map((a) => (
          <Fragment key={a.id}>
            {a.radiusKm ? (
              <Circle
                center={[a.latitude, a.longitude]}
                radius={a.radiusKm * 1000}
                pathOptions={{ color: MAP_COLORS.area }}
                interactive={false}
              />
            ) : null}
            <Marker position={[a.latitude, a.longitude]} icon={areaPin}>
              <Popup>
                <strong>{a.name}</strong>
                <br />
                Affected area{a.radiusKm ? ` · ${a.radiusKm} km radius` : ''}
                {a.detail ? <br /> : null}
                {a.detail}
              </Popup>
            </Marker>
          </Fragment>
        ))}
        {validCamps.map((c) => (
          <Marker key={c.id} position={[c.latitude, c.longitude]} icon={campPin}>
            <Popup>
              <strong>{c.name}</strong>
              <br />
              Relief camp
              {c.detail ? <br /> : null}
              {c.detail}
              {c.href ? (
                <>
                  <br />
                  <Link to={c.href}>Open camp</Link>
                </>
              ) : null}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <div className="flex gap-4 border-t px-3 py-2 text-xs text-muted-foreground">
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-full bg-green-600" />
          Relief camp
        </span>
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-full bg-orange-600" />
          Affected area
        </span>
      </div>
    </div>
  );
}

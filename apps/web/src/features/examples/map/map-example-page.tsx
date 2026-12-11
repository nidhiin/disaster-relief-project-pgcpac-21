import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useEffect, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { PageHeader } from '@/components/page-header';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { sampleLocations, type SampleLocation } from '../sample-data';

// Bundlers rename Leaflet's default marker images, so point Leaflet at the bundled URLs.
const defaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

/**
 * OpenStreetMap tiles. OSM's tile servers are for light use only; for
 * production traffic use your own tile server or a provider and keep the
 * attribution. See https://operations.osmfoundation.org/policies/tiles/
 */
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function FlyTo({ location }: { location: SampleLocation | null }) {
  const map = useMap();
  useEffect(() => {
    if (location) map.flyTo(location.position, 12, { duration: 0.8 });
  }, [map, location]);
  return null;
}

/** DEMO: Leaflet + React Leaflet + OpenStreetMap. */
export function MapExamplePage() {
  useDocumentTitle('Map example');
  const [selected, setSelected] = useState<SampleLocation | null>(null);

  return (
    <>
      <PageHeader
        title="Map"
        description="Leaflet with OpenStreetMap tiles and fictional markers."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <Card className="overflow-hidden py-0">
          <MapContainer
            center={[49.5, 6]}
            zoom={4}
            scrollWheelZoom
            className="z-0 h-[28rem] w-full"
            aria-label="Map showing sample locations"
          >
            <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
            {sampleLocations.map((location) => (
              <Marker key={location.id} position={location.position} icon={defaultIcon}>
                <Popup>
                  <strong>{location.name}</strong>
                  <br />
                  {location.description}
                </Popup>
              </Marker>
            ))}
            <FlyTo location={selected} />
          </MapContainer>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Locations</CardTitle>
            <CardDescription>Select one to fly to it.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {sampleLocations.map((location) => (
              <Button
                key={location.id}
                variant={selected?.id === location.id ? 'secondary' : 'ghost'}
                className="justify-start"
                onClick={() => setSelected(location)}
              >
                {location.name}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

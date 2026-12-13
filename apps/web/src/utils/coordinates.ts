/** Turns the latitude and longitude typed in a form into numbers, or null if they are not usable yet. */
export function parseCoordinates(latitude: string, longitude: string): [number, number] | null {
  if (latitude.trim() === '' || longitude.trim() === '') return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

/** Rounds to 6 decimals (about 10 cm) and drops trailing zeros: 10.5 stays "10.5". */
export function formatCoordinate(value: number): string {
  return String(Number(value.toFixed(6)));
}

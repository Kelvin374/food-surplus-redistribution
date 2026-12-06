export interface GeocodingResult {
  lat: number;
  lng: number;
  displayName: string;
}

/**
 * Forward geocoding using OpenStreetMap Nominatim
 */
export async function geocodeAddress(address: string): Promise<GeocodingResult[]> {
  if (!address.trim()) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    address.trim(),
  )}&limit=5`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error('Geocoding service unavailable');
  }
  const data = (await res.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
  }>;
  return data.map((item) => ({
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
    displayName: item.display_name,
  }));
}

/**
 * Reverse geocoding using OpenStreetMap Nominatim
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
  const data = (await res.json()) as { display_name?: string };
  return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

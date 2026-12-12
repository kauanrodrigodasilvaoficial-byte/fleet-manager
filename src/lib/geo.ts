// Geo / tracking: distância Haversine (referência auxiliar — hodômetro é oficial).

export interface GeoPoint { lat: number; lng: number; at: string; speedKmh?: number }

export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function trackDistanceKm(track: GeoPoint[]): number {
  let total = 0;
  for (let i = 1; i < track.length; i++) total += haversineKm(track[i - 1], track[i]);
  return total;
}

export function detectStops(track: GeoPoint[], minMinutes = 10): { at: string; lat: number; lng: number; minutes: number }[] {
  const stops: { at: string; lat: number; lng: number; minutes: number }[] = [];
  let anchor = 0;
  for (let i = 1; i < track.length; i++) {
    const d = haversineKm(track[anchor], track[i]);
    const dtMin = (new Date(track[i].at).getTime() - new Date(track[anchor].at).getTime()) / 60000;
    if (d > 0.3) {
      if (dtMin >= minMinutes) stops.push({ at: track[anchor].at, lat: track[anchor].lat, lng: track[anchor].lng, minutes: Math.round(dtMin) });
      anchor = i;
    }
  }
  return stops;
}

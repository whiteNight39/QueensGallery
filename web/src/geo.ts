import type { DeliveryBand, LatLng } from "./data";

// Straight-line distance in km. Free (no maps API call); roads are usually ~1.2–1.4x longer,
// which the fee bands absorb. The real build can swap in Google's road distance if she wants.
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

// The fee for a distance, or null when it's beyond the last band (outside the delivery area).
export function feeFor(km: number, bands: DeliveryBand[]): number | null {
  const band = [...bands].sort((x, y) => x.upToKm - y.upToKm).find((b) => km <= b.upToKm);
  return band ? band.fee : null;
}

export const mapsLink = (p: LatLng) => `https://www.google.com/maps?q=${p.lat},${p.lng}`;

// Where the map starts (and place search looks first) for each delivery place. A place the owner adds later
// with no entry here starts at the shop; the buyer can still search for anywhere.
export const ZONE_CENTERS: Record<string, LatLng> = {
  osun: { lat: 7.7719, lng: 4.556 }, // Osogbo
  ibadan: { lat: 7.3775, lng: 3.947 },
  ogun: { lat: 7.1475, lng: 3.3619 }, // Abeokuta
  lagos: { lat: 6.5244, lng: 3.3792 },
  akure: { lat: 7.2571, lng: 5.2058 },
  ekiti: { lat: 7.6211, lng: 5.2214 }, // Ado-Ekiti
  edo: { lat: 6.335, lng: 5.6037 }, // Benin City
  delta: { lat: 6.2006, lng: 6.7341 }, // Asaba
};

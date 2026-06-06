/**
 * Thin wrapper over geofire-common so the rest of the app does not depend on
 * the library API directly.
 */
import {
  geohashForLocation,
  geohashQueryBounds,
  distanceBetween,
  Geopoint,
} from 'geofire-common';

/** Encode a lat/lng into a geohash string for storing on a `stores` doc. */
export const encodeGeohash = (lat: number, lng: number): string =>
  geohashForLocation([lat, lng]);

/** Query bounds covering a circle of `radiusKm` around the point. */
export const getQueryBounds = (
  lat: number,
  lng: number,
  radiusKm: number,
): string[][] => geohashQueryBounds([lat, lng], radiusKm * 1000);

/** Distance in kilometres between two points. */
export const distanceKm = (a: Geopoint, b: Geopoint): number =>
  distanceBetween(a, b);

export type { Geopoint };

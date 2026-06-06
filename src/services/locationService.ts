/**
 * Location service — wraps geolocation + permission requests and reverse
 * geocoding so screens only deal with a simple async API.
 */
import { Platform } from 'react-native';
import Geolocation, {
  GeolocationResponse,
} from '@react-native-community/geolocation';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  Permission,
} from 'react-native-permissions';
import axios from 'axios';
import { GeoPoint } from '../types';
import { config } from '../constants/config';

const LOCATION_PERMISSION: Permission = Platform.select({
  ios: PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
  android: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
  default: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
});

/** Ensures location permission, requesting it if needed. */
export const ensureLocationPermission = async (): Promise<boolean> => {
  const status = await check(LOCATION_PERMISSION);
  if (status === RESULTS.GRANTED) return true;
  if (status === RESULTS.BLOCKED || status === RESULTS.UNAVAILABLE) return false;
  const result = await request(LOCATION_PERMISSION);
  return result === RESULTS.GRANTED;
};

/** Returns the device's current coordinates. Rejects if unavailable. */
export const getCurrentLocation = (): Promise<GeoPoint> =>
  new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (pos: GeolocationResponse) =>
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => reject(new Error(err.message)),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  });

/** Convenience: permission + location in one call. */
export const requestAndGetLocation = async (): Promise<GeoPoint> => {
  const ok = await ensureLocationPermission();
  if (!ok) throw new Error('Location permission denied');
  return getCurrentLocation();
};

/**
 * Reverse geocode a coordinate into a human-readable address using the Google
 * Geocoding API. Returns the formatted address (or empty string on failure).
 */
export const reverseGeocode = async (
  lat: number,
  lng: number,
): Promise<string> => {
  try {
    const url = 'https://maps.googleapis.com/maps/api/geocode/json';
    const { data } = await axios.get(url, {
      params: { latlng: `${lat},${lng}`, key: config.GOOGLE_MAPS_API_KEY },
    });
    return data?.results?.[0]?.formatted_address ?? '';
  } catch {
    return '';
  }
};

/** Builds a Google Maps directions deep link from origin to destination. */
export const buildDirectionsUrl = (
  destLat: number,
  destLng: number,
  originLat?: number,
  originLng?: number,
): string => {
  const base = 'https://www.google.com/maps/dir/?api=1';
  const origin =
    originLat != null && originLng != null
      ? `&origin=${originLat},${originLng}`
      : '';
  return `${base}${origin}&destination=${destLat},${destLng}&travelmode=driving`;
};

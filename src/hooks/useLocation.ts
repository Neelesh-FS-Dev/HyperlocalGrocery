/**
 * Hook that resolves the device location, reverse-geocodes a label and keeps
 * the location store in sync.
 */
import { useCallback } from 'react';
import { useLocationStore } from '../store/locationStore';
import {
  requestAndGetLocation,
  reverseGeocode,
} from '../services/locationService';

export const useLocation = () => {
  const { coords, label, loading, setLocation, setLoading } =
    useLocationStore();

  const detectLocation = useCallback(async (): Promise<boolean> => {
    setLoading(true);
    try {
      const point = await requestAndGetLocation();
      const address = await reverseGeocode(point.lat, point.lng);
      setLocation(point, address || 'Current location');
      return true;
    } catch {
      return false;
    } finally {
      setLoading(false);
    }
  }, [setLocation, setLoading]);

  return { coords, label, loading, detectLocation };
};

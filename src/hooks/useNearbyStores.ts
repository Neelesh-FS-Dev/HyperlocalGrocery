/**
 * Hook for fetching nearby open stores around a coordinate. Supports manual
 * refresh (pull-to-refresh on the home screen).
 */
import { useCallback, useEffect, useState } from 'react';
import { Store, GeoPoint } from '../types';
import { getNearbyStores } from '../services/storeService';
import { config } from '../constants/config';

export const useNearbyStores = (
  coords: GeoPoint | null,
  radiusKm: number = config.DEFAULT_SEARCH_RADIUS_KM,
) => {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!coords) return;
      isRefresh ? setRefreshing(true) : setLoading(true);
      setError(null);
      try {
        const result = await getNearbyStores(coords.lat, coords.lng, radiusKm);
        setStores(result);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load stores');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [coords, radiusKm],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { stores, loading, refreshing, error, refresh };
};

/**
 * Location store — current coordinates + a human-readable label, persisted so
 * the home screen shows the last known location instantly on launch.
 */
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GeoPoint } from '../types';
import { config } from '../constants/config';

interface LocationState {
  coords: GeoPoint | null;
  label: string;
  loading: boolean;

  setLocation: (coords: GeoPoint, label: string) => void;
  setLabel: (label: string) => void;
  setLoading: (loading: boolean) => void;
  hydrate: () => Promise<void>;
}

export const useLocationStore = create<LocationState>(set => ({
  coords: null,
  label: 'Set your location',
  loading: false,

  setLocation: (coords, label) => {
    set({ coords, label });
    AsyncStorage.setItem(
      config.STORAGE_KEYS.LOCATION,
      JSON.stringify({ coords, label }),
    ).catch(() => {});
  },

  setLabel: label => set({ label }),

  setLoading: loading => set({ loading }),

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(config.STORAGE_KEYS.LOCATION);
      if (raw) {
        const parsed = JSON.parse(raw) as { coords: GeoPoint; label: string };
        set({ coords: parsed.coords, label: parsed.label });
      }
    } catch {
      // ignore
    }
  },
}));

/**
 * Auth store — holds the signed-in app user and onboarding state. Persists a
 * lightweight session snapshot to AsyncStorage so the splash screen can route
 * without waiting on a network round-trip.
 */
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppUser, UserRole, Address } from '../types';
import { config } from '../constants/config';

interface AuthState {
  user: AppUser | null;
  storeId: string | null; // owner's store id, if role === 'owner'
  initialized: boolean;

  setUser: (user: AppUser | null) => void;
  setStoreId: (storeId: string | null) => void;
  updateUser: (patch: Partial<AppUser>) => void;
  setAddresses: (addresses: Address[]) => void;
  setInitialized: (v: boolean) => void;
  logout: () => Promise<void>;

  role: () => UserRole | null;
}

const persistSession = (user: AppUser | null, storeId: string | null) => {
  if (!user) {
    AsyncStorage.removeItem(config.STORAGE_KEYS.SESSION).catch(() => {});
    return;
  }
  AsyncStorage.setItem(
    config.STORAGE_KEYS.SESSION,
    JSON.stringify({ uid: user.uid, role: user.role, storeId }),
  ).catch(() => {});
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  storeId: null,
  initialized: false,

  setUser: user => {
    persistSession(user, get().storeId);
    set({ user });
  },

  setStoreId: storeId => {
    persistSession(get().user, storeId);
    set({ storeId });
  },

  updateUser: patch =>
    set(state => {
      const user = state.user ? { ...state.user, ...patch } : state.user;
      persistSession(user, state.storeId);
      return { user };
    }),

  setAddresses: addresses =>
    set(state => ({
      user: state.user ? { ...state.user, addresses } : state.user,
    })),

  setInitialized: v => set({ initialized: v }),

  logout: async () => {
    await AsyncStorage.removeItem(config.STORAGE_KEYS.SESSION);
    set({ user: null, storeId: null });
  },

  role: () => get().user?.role ?? null,
}));

/** Cached session snapshot used by the splash screen for fast routing. */
export const getCachedSession = async (): Promise<{
  uid: string;
  role: UserRole;
  storeId: string | null;
} | null> => {
  try {
    const raw = await AsyncStorage.getItem(config.STORAGE_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Root navigator. Listens to Firebase auth state, loads the user's profile and
 * routes to the auth flow or the correct role-based navigator.
 */
import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { RootStackParamList } from './types';
import { useAuthStore } from '../store/authStore';
import { auth } from '../services/firebase';
import {
  getUserProfile,
  saveFcmToken,
} from '../services/authService';
import { getStoreByOwner } from '../services/storeService';
import {
  getFcmToken,
  onTokenRefresh,
  requestNotificationPermission,
  createNotificationChannel,
} from '../services/notificationService';

import { AuthNavigator } from './AuthNavigator';
import { CustomerNavigator } from './CustomerTabs';
import { OwnerNavigator } from './OwnerTabs';
import { AgentNavigator } from './AgentTabs';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const setUser = useAuthStore(s => s.setUser);
  const setStoreId = useAuthStore(s => s.setStoreId);
  const setInitialized = useAuthStore(s => s.setInitialized);

  // Subscribe to Firebase auth state and hydrate the app profile.
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async firebaseUser => {
      if (!firebaseUser) {
        setUser(null);
        setStoreId(null);
        setInitialized(true);
        return;
      }
      try {
        const profile = await getUserProfile(firebaseUser.uid);
        if (profile) {
          setUser(profile);
          if (profile.role === 'owner') {
            const store = await getStoreByOwner(firebaseUser.uid);
            setStoreId(store?.id ?? null);
          }
        }
        // If no profile yet, the user is mid-onboarding (RoleSelect/Profile).
      } finally {
        setInitialized(true);
      }
    });
    return unsubscribe;
  }, [setUser, setStoreId, setInitialized]);

  // Register for push notifications once a profile is loaded.
  useEffect(() => {
    if (!user) return;
    let unsubscribeRefresh: (() => void) | undefined;
    (async () => {
      try {
        await createNotificationChannel();
        const granted = await requestNotificationPermission();
        if (!granted) return;
        const token = await getFcmToken();
        if (token) await saveFcmToken(user.uid, token);
        unsubscribeRefresh = onTokenRefresh(t => saveFcmToken(user.uid, t));
      } catch {
        // notifications are best-effort
      }
    })();
    return () => unsubscribeRefresh?.();
  }, [user]);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      ) : user.role === 'owner' ? (
        <Stack.Screen name="Owner" component={OwnerNavigator} />
      ) : user.role === 'agent' ? (
        <Stack.Screen name="Agent" component={AgentNavigator} />
      ) : (
        <Stack.Screen name="Customer" component={CustomerNavigator} />
      )}
    </Stack.Navigator>
  );
};

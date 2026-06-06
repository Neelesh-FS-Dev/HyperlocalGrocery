/**
 * Profile setup — collects the name plus role-specific fields. For owners it
 * also creates the store document (with a map pin), for agents the vehicle type.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { AuthStackParamList } from '../../navigation/types';
import { VehicleType, GeoPoint } from '../../types';
import { colors } from '../../constants/colors';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { MapViewComponent } from '../../components/shared/MapViewComponent';
import {
  createUserProfile,
  getCurrentAuthUser,
} from '../../services/authService';
import { createStore } from '../../services/storeService';
import {
  requestAndGetLocation,
  reverseGeocode,
} from '../../services/locationService';
import { useAuthStore } from '../../store/authStore';

type Props = NativeStackScreenProps<AuthStackParamList, 'ProfileSetup'>;

const VEHICLES: { type: VehicleType; icon: string; label: string }[] = [
  { type: 'bike', icon: 'motorbike', label: 'Bike' },
  { type: 'scooter', icon: 'scooter', label: 'Scooter' },
  { type: 'bicycle', icon: 'bike', label: 'Bicycle' },
  { type: 'car', icon: 'car', label: 'Car' },
];

export const ProfileSetupScreen: React.FC<Props> = ({ route }) => {
  const { t } = useTranslation();
  const { role } = route.params;
  const setUser = useAuthStore(s => s.setUser);
  const setStoreId = useAuthStore(s => s.setStoreId);

  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [pin, setPin] = useState<GeoPoint | null>(null);
  const [vehicle, setVehicle] = useState<VehicleType>('bike');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);

  // Pre-fill the map pin with the owner's current location.
  useEffect(() => {
    if (role !== 'owner') return;
    (async () => {
      setLocating(true);
      try {
        const point = await requestAndGetLocation();
        setPin(point);
        const addr = await reverseGeocode(point.lat, point.lng);
        if (addr) setStoreAddress(addr);
      } catch {
        // user can drop the pin manually
      } finally {
        setLocating(false);
      }
    })();
  }, [role]);

  const canSubmit =
    name.trim().length >= 2 &&
    (role !== 'owner' ||
      (storeName.trim().length >= 2 && storeAddress.trim().length >= 4 && pin));

  const handleSave = async () => {
    if (!canSubmit) return;
    const current = getCurrentAuthUser();
    if (!current) {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
      return;
    }
    setLoading(true);
    try {
      const profile = await createUserProfile({
        name,
        role,
        vehicleType: role === 'agent' ? vehicle : undefined,
      });

      if (role === 'owner' && pin) {
        const storeId = await createStore({
          ownerId: current.uid,
          name: storeName,
          phone: current.phoneNumber ?? '',
          address: storeAddress,
          lat: pin.lat,
          lng: pin.lng,
        });
        setStoreId(storeId);
      }

      Toast.show({ type: 'success', text1: t('toast.profileSaved') });
      setUser(profile); // RootNavigator routes to the role navigator
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: t('toast.somethingWrong'),
        text2: e instanceof Error ? e.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{t('auth.setupProfile')}</Text>

        <Input
          label={t('auth.yourName')}
          value={name}
          onChangeText={setName}
          autoFocus
        />

        {role === 'owner' && (
          <>
            <Input
              label={t('auth.storeName')}
              value={storeName}
              onChangeText={setStoreName}
            />
            <Input
              label={t('auth.storeAddress')}
              value={storeAddress}
              onChangeText={setStoreAddress}
              multiline
            />
            <Text style={styles.sectionLabel}>{t('auth.pinStoreLocation')}</Text>
            <MapViewComponent
              markers={
                pin
                  ? [{ id: 'store', coordinate: pin, pinType: 'store', title: storeName }]
                  : []
              }
              initialRegion={pin ?? undefined}
              draggableMarkerId="store"
              onMarkerDragEnd={setPin}
              onMapPress={setPin}
              style={styles.map}
            />
            <Text style={styles.hint}>
              {locating
                ? t('common.loading')
                : 'Tap the map or drag the pin to set your store location'}
            </Text>
          </>
        )}

        {role === 'agent' && (
          <>
            <Text style={styles.sectionLabel}>{t('auth.vehicleType')}</Text>
            <View style={styles.vehicleRow}>
              {VEHICLES.map(v => {
                const active = vehicle === v.type;
                return (
                  <Pressable
                    key={v.type}
                    onPress={() => setVehicle(v.type)}
                    style={[styles.vehicle, active && styles.vehicleActive]}>
                    <Icon
                      name={v.icon}
                      size={28}
                      color={active ? colors.white : colors.primary}
                    />
                    <Text
                      style={[
                        styles.vehicleLabel,
                        active && styles.vehicleLabelActive,
                      ]}>
                      {v.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={t('common.continue')}
          onPress={handleSave}
          loading={loading}
          disabled={!canSubmit}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 24, gap: 12, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: 8 },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 8,
  },
  map: { height: 200, marginTop: 4 },
  hint: { fontSize: 12, color: colors.textMuted },
  vehicleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  vehicle: {
    width: '47%',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 6,
  },
  vehicleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  vehicleLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  vehicleLabelActive: { color: colors.white },
  footer: { padding: 24 },
});

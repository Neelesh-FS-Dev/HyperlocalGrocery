/**
 * Address management — list saved addresses, add a new one (with a map pin),
 * set the default and delete. In `selectMode` (from checkout) picking an address
 * sets it default and returns to the previous screen.
 */
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Address, GeoPoint } from '../../types';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { MapViewComponent } from '../../components/shared/MapViewComponent';
import { useAuthStore } from '../../store/authStore';
import { saveAddresses } from '../../services/authService';
import { requestAndGetLocation, reverseGeocode } from '../../services/locationService';

type Route = RouteProp<CustomerStackParamList, 'Address'>;

const emptyForm = {
  label: 'Home',
  line1: '',
  line2: '',
  city: '',
  pincode: '',
};

export const AddressScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const selectMode = route.params?.selectMode ?? false;

  const user = useAuthStore(s => s.user);
  const setAddresses = useAuthStore(s => s.setAddresses);

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [pin, setPin] = useState<GeoPoint | null>(null);
  const [saving, setSaving] = useState(false);

  const addresses = user?.addresses ?? [];

  const persist = async (next: Address[]) => {
    if (!user) return;
    setAddresses(next);
    await saveAddresses(user.uid, next);
  };

  const handleDetect = async () => {
    try {
      const point = await requestAndGetLocation();
      setPin(point);
      const addr = await reverseGeocode(point.lat, point.lng);
      if (addr) setForm(f => ({ ...f, line1: f.line1 || addr }));
    } catch {
      Toast.show({ type: 'error', text1: t('toast.noLocation') });
    }
  };

  const handleSave = async () => {
    if (!form.line1.trim() || !form.city.trim() || form.pincode.length !== 6) {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
      return;
    }
    setSaving(true);
    try {
      const newAddress: Address = {
        id: `addr_${Date.now()}`,
        label: form.label.trim() || 'Home',
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        lat: pin?.lat ?? 0,
        lng: pin?.lng ?? 0,
        isDefault: addresses.length === 0,
      };
      await persist([...addresses, newAddress]);
      Toast.show({ type: 'success', text1: t('toast.addressSaved') });
      setForm(emptyForm);
      setPin(null);
      setAdding(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (id: string) => {
    const next = addresses.map(a => ({ ...a, isDefault: a.id === id }));
    await persist(next);
    if (selectMode) navigation.goBack();
  };

  const handleDelete = async (id: string) => {
    const next = addresses.filter(a => a.id !== id);
    if (next.length && !next.some(a => a.isDefault)) next[0].isDefault = true;
    await persist(next);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        {selectMode && (
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <Icon name="arrow-left" size={24} color={colors.text} />
          </Pressable>
        )}
        <Text style={styles.title}>{t('customer.myAddresses')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {addresses.map(addr => (
          <Card
            key={addr.id}
            style={styles.addrCard}
            onPress={selectMode ? () => handleSetDefault(addr.id) : undefined}>
            <View style={styles.addrRow}>
              <Icon
                name={addr.isDefault ? 'map-marker-check' : 'map-marker-outline'}
                size={22}
                color={addr.isDefault ? colors.primary : colors.textSecondary}
              />
              <View style={styles.flex}>
                <Text style={styles.addrLabel}>
                  {addr.label}
                  {addr.isDefault ? '  ·  Default' : ''}
                </Text>
                <Text style={styles.addrText}>
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city} -{' '}
                  {addr.pincode}
                </Text>
              </View>
            </View>
            <View style={styles.addrActions}>
              {!addr.isDefault && (
                <Pressable onPress={() => handleSetDefault(addr.id)}>
                  <Text style={styles.actionLink}>Set default</Text>
                </Pressable>
              )}
              <Pressable onPress={() => handleDelete(addr.id)}>
                <Text style={[styles.actionLink, styles.deleteLink]}>
                  {t('common.delete')}
                </Text>
              </Pressable>
            </View>
          </Card>
        ))}

        {adding ? (
          <Card style={styles.formCard}>
            <Text style={styles.formTitle}>{t('customer.addAddress')}</Text>
            <Input label="Label (Home / Work)" value={form.label} onChangeText={v => setForm(f => ({ ...f, label: v }))} />
            <Input label="Address line 1" value={form.line1} onChangeText={v => setForm(f => ({ ...f, line1: v }))} />
            <Input label="Address line 2 (optional)" value={form.line2} onChangeText={v => setForm(f => ({ ...f, line2: v }))} />
            <Input label="City" value={form.city} onChangeText={v => setForm(f => ({ ...f, city: v }))} />
            <Input
              label="Pincode"
              value={form.pincode}
              onChangeText={v => setForm(f => ({ ...f, pincode: v.replace(/[^\d]/g, '').slice(0, 6) }))}
              keyboardType="number-pad"
              maxLength={6}
            />
            <Pressable style={styles.detectBtn} onPress={handleDetect}>
              <Icon name="crosshairs-gps" size={18} color={colors.primary} />
              <Text style={styles.actionLink}>Use my current location</Text>
            </Pressable>
            {pin && (
              <MapViewComponent
                markers={[{ id: 'addr', coordinate: pin, pinType: 'customer' }]}
                initialRegion={pin}
                draggableMarkerId="addr"
                onMarkerDragEnd={setPin}
                onMapPress={setPin}
                style={styles.map}
              />
            )}
            <View style={styles.formActions}>
              <Button label={t('common.cancel')} variant="outline" onPress={() => setAdding(false)} fullWidth={false} style={styles.halfBtn} />
              <Button label={t('common.save')} onPress={handleSave} loading={saving} fullWidth={false} style={styles.halfBtn} />
            </View>
          </Card>
        ) : (
          <Button
            label={t('customer.addAddress')}
            icon="plus"
            variant="outline"
            onPress={() => setAdding(true)}
            style={styles.addBtn}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  scroll: { padding: 12, gap: 12, paddingBottom: 24 },
  addrCard: { gap: 10 },
  addrRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  addrLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  addrText: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  addrActions: { flexDirection: 'row', gap: 18, justifyContent: 'flex-end' },
  actionLink: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  deleteLink: { color: colors.error },
  formCard: { gap: 4 },
  formTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 8 },
  detectBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 8 },
  map: { height: 180, marginBottom: 8 },
  formActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  halfBtn: { flex: 1 },
  addBtn: { marginTop: 4 },
});

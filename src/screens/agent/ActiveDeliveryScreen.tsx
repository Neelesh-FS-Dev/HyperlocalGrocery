/**
 * Active delivery — map with store + customer pins, two navigation legs (deep
 * links into Google Maps) and OTP verification that completes the delivery.
 */
import React, { useEffect, useState } from 'react';
import {
  Linking,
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

import { AgentStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Order, Store } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { OTPInput } from '../../components/ui/OTPInput';
import {
  MapViewComponent,
  MapMarker,
} from '../../components/shared/MapViewComponent';
import { formatCurrency } from '../../utils/formatCurrency';
import { subscribeOrder, verifyDeliveryOtp } from '../../services/orderService';
import { getStore } from '../../services/storeService';
import { buildDirectionsUrl } from '../../services/locationService';

type Route = RouteProp<AgentStackParamList, 'ActiveDelivery'>;

export const ActiveDeliveryScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { params } = useRoute<Route>();
  const { orderId } = params;

  const [order, setOrder] = useState<Order | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => subscribeOrder(orderId, setOrder), [orderId]);
  useEffect(() => {
    if (order?.storeId) getStore(order.storeId).then(setStore);
  }, [order?.storeId]);

  if (!order) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={styles.loading}>{t('common.loading')}</Text>
      </SafeAreaView>
    );
  }

  const delivered = order.status === 'delivered';

  const markers: MapMarker[] = [];
  if (store) {
    markers.push({
      id: 'store',
      coordinate: { lat: store.lat, lng: store.lng },
      title: store.name,
      pinType: 'store',
    });
  }
  markers.push({
    id: 'customer',
    coordinate: { lat: order.deliveryAddress.lat, lng: order.deliveryAddress.lng },
    title: order.deliveryAddress.label,
    pinType: 'customer',
  });

  const openMaps = (lat: number, lng: number) =>
    Linking.openURL(buildDirectionsUrl(lat, lng));

  const handleVerify = async (value: string) => {
    setVerifying(true);
    try {
      await verifyDeliveryOtp(orderId, value);
      Toast.show({ type: 'success', text1: t('toast.deliveryComplete') });
      navigation.goBack();
    } catch {
      Toast.show({ type: 'error', text1: t('toast.wrongOtp') });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {t('agent.activeDelivery')} · #{orderId.slice(0, 6).toUpperCase()}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <MapViewComponent markers={markers} showPolyline style={styles.map} />

        {/* Step 1: pickup */}
        <Card style={styles.legCard}>
          <View style={styles.legHead}>
            <View style={[styles.legBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.legNum}>1</Text>
            </View>
            <Text style={styles.legTitle}>{t('agent.pickupOrder')}</Text>
          </View>
          <Text style={styles.legAddress}>
            {store?.name} · {store?.address}
          </Text>
          <Button
            label={t('agent.navigateToStore')}
            variant="outline"
            icon="navigation"
            onPress={() => store && openMaps(store.lat, store.lng)}
          />
        </Card>

        {/* Step 2: deliver */}
        <Card style={styles.legCard}>
          <View style={styles.legHead}>
            <View style={[styles.legBadge, { backgroundColor: colors.accent }]}>
              <Text style={styles.legNum}>2</Text>
            </View>
            <Text style={styles.legTitle}>{t('agent.deliverOrder')}</Text>
          </View>
          <Text style={styles.legAddress}>
            {order.customerName} · {order.deliveryAddress.line1},{' '}
            {order.deliveryAddress.city} - {order.deliveryAddress.pincode}
          </Text>
          <View style={styles.legActions}>
            <Button
              label={t('agent.openInMaps')}
              variant="outline"
              icon="map"
              fullWidth={false}
              style={styles.flex}
              onPress={() =>
                openMaps(order.deliveryAddress.lat, order.deliveryAddress.lng)
              }
            />
            <Button
              label={t('customer.callAgent').replace('Agent', 'Customer')}
              variant="outline"
              icon="phone"
              fullWidth={false}
              style={styles.flex}
              onPress={() =>
                order.customerPhone &&
                Linking.openURL(`tel:${order.customerPhone}`)
              }
            />
          </View>
        </Card>

        {/* Items */}
        <Card style={styles.legCard}>
          <Text style={styles.legTitle}>Items ({order.items.length})</Text>
          {order.items.map(i => (
            <View key={i.productId} style={styles.itemRow}>
              <Text style={styles.itemName} numberOfLines={1}>
                {i.name} ×{i.quantity}
              </Text>
              <Text style={styles.itemPrice}>
                {formatCurrency(i.price * i.quantity)}
              </Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.itemRow}>
            <Text style={styles.totalLabel}>
              {order.paymentMethod === 'cod' ? 'Collect (COD)' : 'Paid online'}
            </Text>
            <Text style={styles.totalValue}>
              {formatCurrency(order.totalAmount)}
            </Text>
          </View>
        </Card>

        {/* OTP */}
        {!delivered ? (
          <Card style={styles.otpCard}>
            <Text style={styles.otpTitle}>{t('agent.enterOtp')}</Text>
            <OTPInput
              length={4}
              autoFocus={false}
              onChange={setOtp}
              onComplete={handleVerify}
            />
            <Button
              label={t('agent.verifyDelivery')}
              onPress={() => handleVerify(otp)}
              loading={verifying}
              disabled={otp.length !== 4}
              style={styles.verifyBtn}
            />
          </Card>
        ) : (
          <Card style={[styles.otpCard, styles.doneCard]}>
            <Icon name="check-circle" size={40} color={colors.success} />
            <Text style={styles.doneText}>{t('toast.deliveryComplete')}</Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  loading: { textAlign: 'center', marginTop: 40, color: colors.textSecondary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  scroll: { padding: 12, gap: 12, paddingBottom: 24 },
  map: { height: 200 },
  legCard: { gap: 10 },
  legHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legNum: { color: colors.white, fontWeight: '800' },
  legTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  legAddress: { fontSize: 13, color: colors.textSecondary },
  legActions: { flexDirection: 'row', gap: 10 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  itemName: { fontSize: 14, color: colors.textSecondary, flex: 1, marginRight: 8 },
  itemPrice: { fontSize: 14, color: colors.text, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: 8 },
  totalLabel: { fontSize: 15, fontWeight: '800', color: colors.text },
  totalValue: { fontSize: 17, fontWeight: '800', color: colors.primary },
  otpCard: { alignItems: 'center', gap: 14, paddingVertical: 20 },
  otpTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  verifyBtn: { alignSelf: 'stretch' },
  doneCard: {},
  doneText: { fontSize: 16, fontWeight: '800', color: colors.success },
});

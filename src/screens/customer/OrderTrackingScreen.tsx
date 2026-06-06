/**
 * Order tracking — live status stepper (onSnapshot), delivery OTP to share with
 * the agent, a map of store + delivery location when out for delivery, plus
 * call-agent and cancel-order actions.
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

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Order, OrderStatus, AppUser, Store } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { MapViewComponent, MapMarker } from '../../components/shared/MapViewComponent';
import { formatCurrency } from '../../utils/formatCurrency';
import { subscribeOrder, cancelOrder } from '../../services/orderService';
import { getUserProfile } from '../../services/authService';
import { getStore } from '../../services/storeService';

type Route = RouteProp<CustomerStackParamList, 'OrderTracking'>;

const STEPS: { status: OrderStatus; icon: string }[] = [
  { status: 'placed', icon: 'receipt' },
  { status: 'accepted', icon: 'check-circle' },
  { status: 'packed', icon: 'package-variant-closed' },
  { status: 'out_for_delivery', icon: 'bike-fast' },
  { status: 'delivered', icon: 'home-check' },
];

export const OrderTrackingScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { params } = useRoute<Route>();
  const { orderId } = params;

  const [order, setOrder] = useState<Order | null>(null);
  const [agent, setAgent] = useState<AppUser | null>(null);
  const [store, setStore] = useState<Store | null>(null);

  useEffect(() => subscribeOrder(orderId, setOrder), [orderId]);

  useEffect(() => {
    if (order?.agentId) getUserProfile(order.agentId).then(setAgent);
  }, [order?.agentId]);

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

  const currentIndex = STEPS.findIndex(s => s.status === order.status);
  const isCancelled = order.status === 'cancelled';
  const outForDelivery = order.status === 'out_for_delivery';

  const handleCancel = async () => {
    try {
      await cancelOrder(orderId);
      Toast.show({ type: 'success', text1: t('status.cancelled') });
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    }
  };

  const handleCall = () => {
    if (agent?.phone) Linking.openURL(`tel:${agent.phone}`);
  };

  const mapMarkers: MapMarker[] = [];
  if (store) {
    mapMarkers.push({
      id: 'store',
      coordinate: { lat: store.lat, lng: store.lng },
      title: store.name,
      pinType: 'store',
    });
  }
  mapMarkers.push({
    id: 'customer',
    coordinate: {
      lat: order.deliveryAddress.lat,
      lng: order.deliveryAddress.lng,
    },
    title: order.deliveryAddress.label,
    pinType: 'customer',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {t('customer.trackOrder')} · #{orderId.slice(0, 6).toUpperCase()}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* OTP card */}
        {(outForDelivery || order.status === 'packed') && !isCancelled && (
          <Card style={[styles.card, styles.otpCard]}>
            <Text style={styles.otpHint}>{t('customer.deliveryOtp')}</Text>
            <Text style={styles.otp}>{order.deliveryOTP}</Text>
          </Card>
        )}

        {/* Status stepper */}
        <Card style={styles.card}>
          {isCancelled ? (
            <View style={styles.cancelledRow}>
              <Icon name="close-circle" size={28} color={colors.error} />
              <Text style={styles.cancelledText}>{t('status.cancelled')}</Text>
            </View>
          ) : (
            STEPS.map((step, idx) => {
              const done = idx <= currentIndex;
              const active = idx === currentIndex;
              return (
                <View key={step.status} style={styles.stepRow}>
                  <View style={styles.stepIndicator}>
                    <View
                      style={[
                        styles.stepCircle,
                        done && styles.stepCircleDone,
                        active && styles.stepCircleActive,
                      ]}>
                      <Icon
                        name={step.icon}
                        size={18}
                        color={done ? colors.white : colors.textMuted}
                      />
                    </View>
                    {idx < STEPS.length - 1 && (
                      <View
                        style={[
                          styles.stepLine,
                          idx < currentIndex && styles.stepLineDone,
                        ]}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      done && styles.stepLabelDone,
                      active && styles.stepLabelActive,
                    ]}>
                    {t(`status.${step.status}`)}
                  </Text>
                </View>
              );
            })
          )}
        </Card>

        {/* Map when out for delivery */}
        {outForDelivery && (
          <View style={styles.card}>
            <MapViewComponent markers={mapMarkers} showPolyline />
          </View>
        )}

        {/* Agent / call */}
        {order.agentId && (outForDelivery || order.status === 'packed') && (
          <Card style={styles.card}>
            <View style={styles.agentRow}>
              <Icon name="account-circle" size={36} color={colors.primary} />
              <View style={styles.flex}>
                <Text style={styles.agentName}>
                  {agent?.name ?? 'Delivery Partner'}
                </Text>
                <Text style={styles.agentMeta}>{t('agent.deliveries')}</Text>
              </View>
              <Pressable style={styles.callBtn} onPress={handleCall}>
                <Icon name="phone" size={20} color={colors.white} />
              </Pressable>
            </View>
          </Card>
        )}

        {/* Summary */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>{order.storeName}</Text>
          {order.items.map(i => (
            <View key={i.productId} style={styles.summaryRow}>
              <Text style={styles.summaryName} numberOfLines={1}>
                {i.name} ×{i.quantity}
              </Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(i.price * i.quantity)}
              </Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>{t('customer.total')}</Text>
            <Text style={styles.totalValue}>
              {formatCurrency(order.totalAmount)}
            </Text>
          </View>
          <Text style={styles.payMeta}>
            {order.paymentMethod === 'cod'
              ? t('customer.cod')
              : t('customer.payOnline')}{' '}
            · {t(`status.${order.status}`)}
          </Text>
        </Card>
      </ScrollView>

      {order.status === 'placed' && (
        <View style={styles.footer}>
          <Button
            label={t('customer.cancelOrder')}
            onPress={handleCancel}
            variant="outline"
          />
        </View>
      )}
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
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  scroll: { padding: 12, gap: 12, paddingBottom: 24 },
  card: { marginBottom: 0 },
  otpCard: { backgroundColor: colors.primary, alignItems: 'center' },
  otpHint: { color: colors.primaryLight, fontSize: 13, fontWeight: '600' },
  otp: {
    color: colors.white,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: 8,
    marginTop: 4,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepIndicator: { alignItems: 'center' },
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepCircleActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  stepLine: { width: 2, height: 28, backgroundColor: colors.border },
  stepLineDone: { backgroundColor: colors.primary },
  stepLabel: { fontSize: 15, color: colors.textMuted, marginTop: 8, fontWeight: '600' },
  stepLabelDone: { color: colors.text },
  stepLabelActive: { color: colors.accent, fontWeight: '800' },
  cancelledRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cancelledText: { fontSize: 18, fontWeight: '800', color: colors.error },
  agentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  agentName: { fontSize: 15, fontWeight: '700', color: colors.text },
  agentMeta: { fontSize: 12, color: colors.textSecondary },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryName: { fontSize: 14, color: colors.textSecondary, flex: 1, marginRight: 8 },
  summaryValue: { fontSize: 14, color: colors.text, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: 8 },
  totalLabel: { fontSize: 16, fontWeight: '800', color: colors.text },
  totalValue: { fontSize: 18, fontWeight: '800', color: colors.primary },
  payMeta: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
  footer: {
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});

/**
 * Checkout — address + slot confirmation, payment method selection and order
 * placement (Razorpay or COD). On success creates the order, decrements stock,
 * clears the cart and routes to order tracking.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Address, OrderItem, PaymentMethod } from '../../types';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatCurrency } from '../../utils/formatCurrency';
import { labelForDateKey } from '../../utils/dateHelpers';
import { getSlotDefinition } from '../../constants/slots';
import { useCart } from '../../hooks/useCart';
import { useAuthStore } from '../../store/authStore';
import { createOrder } from '../../services/orderService';
import { decrementStock } from '../../services/productService';
import {
  createPaymentOrder,
  openCheckout,
  verifyPayment,
} from '../../services/razorpayService';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

export const CheckoutScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const cart = useCart();
  const user = useAuthStore(s => s.user);

  // Derived from the user's default address so it stays in sync after the
  // customer changes their default on the Address screen and returns.
  const address = useMemo<Address | null>(() => {
    if (!user?.addresses?.length) return null;
    return user.addresses.find(a => a.isDefault) ?? user.addresses[0];
  }, [user]);

  const [payment, setPayment] = useState<PaymentMethod>('cod');
  const [placing, setPlacing] = useState(false);

  const slotDef = cart.selectedSlot
    ? getSlotDefinition(cart.selectedSlot.slot)
    : null;

  const handlePlaceOrder = async () => {
    if (!user || !cart.storeId || !cart.selectedSlot || !address) {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
      return;
    }
    setPlacing(true);
    try {
      const items: OrderItem[] = cart.items.map(i => ({
        productId: i.productId,
        name: i.name,
        price: i.price,
        unit: i.unit,
        quantity: i.quantity,
      }));

      const orderInput = {
        customerId: user.uid,
        customerName: user.name,
        customerPhone: user.phone,
        storeId: cart.storeId,
        storeName: cart.storeName ?? '',
        items,
        subtotal: cart.subtotal,
        deliveryFee: cart.deliveryFee,
        taxes: cart.taxes,
        totalAmount: cart.total,
        deliverySlot: cart.selectedSlot,
        deliveryAddress: address,
        paymentMethod: payment,
      };

      let orderId: string;
      if (payment === 'razorpay') {
        // 1. Server creates a Razorpay order so Checkout has a real order_id;
        //    payments without one are auto-refunded by Razorpay.
        const paymentOrder = await createPaymentOrder(cart.total);
        // 2. Native Checkout sheet — rejects if the user cancels or it fails.
        const result = await openCheckout({
          order: paymentOrder,
          contact: user.phone,
          name: cart.storeName ?? undefined,
        });
        // 3. Persist the order, carrying the Razorpay ids for reconciliation.
        ({ orderId } = await createOrder({
          ...orderInput,
          razorpayOrderId: paymentOrder.razorpayOrderId,
          razorpayPaymentId: result.razorpay_payment_id,
        }));
        // 4. Server verifies the signature and marks the order paid; throws if
        //    the signature is invalid.
        await verifyPayment({ orderId, result });
      } else {
        ({ orderId } = await createOrder(orderInput));
      }

      // Best-effort stock decrement (also enforced server-side ideally).
      await Promise.all(
        items.map(i =>
          decrementStock(cart.storeId!, i.productId, i.quantity).catch(() => {}),
        ),
      );

      cart.clear();
      Toast.show({ type: 'success', text1: t('customer.orderPlaced') });
      navigation.reset({
        index: 0,
        routes: [{ name: 'OrderTracking', params: { orderId } }],
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      Toast.show({
        type: 'error',
        text1:
          payment === 'razorpay'
            ? t('toast.paymentFailed')
            : t('toast.somethingWrong'),
        text2: msg.includes('Slot full') ? t('customer.slotFull') : msg,
      });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('customer.checkout')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Address */}
        <Card style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>{t('customer.deliveryAddress')}</Text>
            <Pressable
              onPress={() => navigation.navigate('Address', { selectMode: true })}>
              <Text style={styles.changeLink}>{t('customer.changeLocation')}</Text>
            </Pressable>
          </View>
          {address ? (
            <View style={styles.addressRow}>
              <Icon name="map-marker" size={20} color={colors.primary} />
              <View style={styles.flex}>
                <Text style={styles.addressLabel}>{address.label}</Text>
                <Text style={styles.addressText}>
                  {address.line1}
                  {address.line2 ? `, ${address.line2}` : ''}, {address.city} -{' '}
                  {address.pincode}
                </Text>
              </View>
            </View>
          ) : (
            <Pressable
              style={styles.addAddress}
              onPress={() => navigation.navigate('Address', { selectMode: true })}>
              <Icon name="plus-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.changeLink}>{t('customer.addAddress')}</Text>
            </Pressable>
          )}
        </Card>

        {/* Slot */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>{t('customer.selectSlot')}</Text>
          {cart.selectedSlot && slotDef && (
            <View style={styles.slotRow}>
              <Icon name="clock-outline" size={20} color={colors.primary} />
              <Text style={styles.slotText}>
                {labelForDateKey(cart.selectedSlot.date)} · {slotDef.label} (
                {slotDef.displayTime})
              </Text>
            </View>
          )}
        </Card>

        {/* Payment */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>{t('customer.paymentMethod')}</Text>
          {(
            [
              { id: 'razorpay', icon: 'credit-card-outline', label: t('customer.payOnline') },
              { id: 'cod', icon: 'cash', label: t('customer.cod') },
            ] as { id: PaymentMethod; icon: string; label: string }[]
          ).map(opt => {
            const active = payment === opt.id;
            return (
              <Pressable
                key={opt.id}
                style={[styles.payOption, active && styles.payOptionActive]}
                onPress={() => setPayment(opt.id)}>
                <Icon
                  name={opt.icon}
                  size={22}
                  color={active ? colors.primary : colors.textSecondary}
                />
                <Text style={[styles.payLabel, active && styles.payLabelActive]}>
                  {opt.label}
                </Text>
                <Icon
                  name={active ? 'radiobox-marked' : 'radiobox-blank'}
                  size={22}
                  color={active ? colors.primary : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </Card>

        {/* Summary */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Order Summary</Text>
          {cart.items.map(i => (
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
            <Text style={styles.totalValue}>{formatCurrency(cart.total)}</Text>
          </View>
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={`${t('customer.placeOrder')} · ${formatCurrency(cart.total)}`}
          onPress={handlePlaceOrder}
          loading={placing}
          disabled={!address || !cart.selectedSlot || cart.items.length === 0}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
  scroll: { padding: 12, gap: 12, paddingBottom: 24 },
  card: { marginBottom: 0 },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 },
  changeLink: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  addressRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  addressLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  addressText: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  addAddress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  slotText: { fontSize: 14, color: colors.text, fontWeight: '600', flex: 1 },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 10,
    marginBottom: 8,
  },
  payOptionActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  payLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  payLabelActive: { color: colors.primaryDark },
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
  footer: {
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});

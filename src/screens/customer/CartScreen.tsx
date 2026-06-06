/**
 * Cart — line items (qty controls + swipe to remove), price breakdown, delivery
 * slot picker and a proceed-to-checkout CTA.
 */
import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Swipeable } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { Button } from '../../components/ui/Button';
import { DeliverySlotPicker } from '../../components/shared/DeliverySlotPicker';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../hooks/useCart';
import { CartItem } from '../../types';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

export const CartScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const cart = useCart();

  if (cart.items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={styles.title}>{t('customer.yourCart')}</Text>
        <View style={styles.empty}>
          <Icon name="cart-outline" size={72} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>{t('customer.emptyCart')}</Text>
          <Text style={styles.emptyDesc}>{t('customer.emptyCartDesc')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const renderRightActions = (productId: string) => (
    <Pressable
      style={styles.deleteAction}
      onPress={() => cart.remove(productId)}>
      <Icon name="trash-can-outline" size={24} color={colors.white} />
      <Text style={styles.deleteText}>{t('common.remove')}</Text>
    </Pressable>
  );

  const renderItem = (item: CartItem) => (
    <Swipeable
      key={item.productId}
      renderRightActions={() => renderRightActions(item.productId)}
      overshootRight={false}>
      <View style={styles.itemRow}>
        <Image
          source={{
            uri:
              item.imageUrl ||
              'https://via.placeholder.com/80x80.png?text=Item',
          }}
          style={styles.thumb}
        />
        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.itemUnit}>{item.unit}</Text>
          <Text style={styles.itemPrice}>{formatCurrency(item.price)}</Text>
        </View>
        <View style={styles.stepper}>
          <Pressable
            onPress={() => cart.decrement(item.productId)}
            style={styles.stepBtn}
            hitSlop={6}>
            <Icon name="minus" size={18} color={colors.primary} />
          </Pressable>
          <Text style={styles.qty}>{item.quantity}</Text>
          <Pressable
            onPress={() => cart.increment(item.productId)}
            disabled={item.quantity >= item.stock}
            style={styles.stepBtn}
            hitSlop={6}>
            <Icon
              name="plus"
              size={18}
              color={
                item.quantity >= item.stock ? colors.textMuted : colors.primary
              }
            />
          </Pressable>
        </View>
      </View>
    </Swipeable>
  );

  const PriceRow = ({
    label,
    value,
    free,
    bold,
  }: {
    label: string;
    value: number;
    free?: boolean;
    bold?: boolean;
  }) => (
    <View style={styles.priceRow}>
      <Text style={[styles.priceLabel, bold && styles.priceBold]}>{label}</Text>
      {free ? (
        <Text style={styles.freeTag}>{t('common.free')}</Text>
      ) : (
        <Text style={[styles.priceValue, bold && styles.priceBold]}>
          {formatCurrency(value)}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('customer.yourCart')}</Text>
      <ScrollView contentContainerStyle={styles.scroll}>
        {cart.storeName && (
          <View style={styles.storeRow}>
            <Icon name="storefront" size={18} color={colors.primary} />
            <Text style={styles.storeName}>{cart.storeName}</Text>
          </View>
        )}

        <View style={styles.itemsCard}>{cart.items.map(renderItem)}</View>

        {/* Slot picker */}
        {cart.storeId && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('customer.selectSlot')}</Text>
            <DeliverySlotPicker
              storeId={cart.storeId}
              value={cart.selectedSlot}
              onChange={cart.setSlot}
            />
          </View>
        )}

        {/* Price breakdown */}
        <View style={styles.section}>
          <PriceRow label={t('customer.subtotal')} value={cart.subtotal} />
          <PriceRow
            label={t('customer.deliveryFee')}
            value={cart.deliveryFee}
            free={cart.deliveryFee === 0}
          />
          <PriceRow label={t('customer.taxes')} value={cart.taxes} />
          <View style={styles.divider} />
          <PriceRow label={t('customer.total')} value={cart.total} bold />
          {cart.subtotal < config.FREE_DELIVERY_THRESHOLD && (
            <Text style={styles.freeHint}>
              Add {formatCurrency(config.FREE_DELIVERY_THRESHOLD - cart.subtotal)}{' '}
              more for free delivery
            </Text>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={t('customer.proceedToCheckout')}
          onPress={() => navigation.navigate('Checkout')}
          disabled={!cart.selectedSlot}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  scroll: { paddingBottom: 24 },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  storeName: { fontSize: 14, fontWeight: '700', color: colors.text },
  itemsCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 12,
    borderRadius: 14,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: colors.background,
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: colors.text },
  itemUnit: { fontSize: 12, color: colors.textSecondary },
  itemPrice: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 8,
  },
  stepBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  qty: { minWidth: 22, textAlign: 'center', fontWeight: '700', color: colors.text },
  deleteAction: {
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 90,
    gap: 2,
  },
  deleteText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  section: {
    backgroundColor: colors.surface,
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 14,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  priceLabel: { fontSize: 14, color: colors.textSecondary },
  priceValue: { fontSize: 14, color: colors.text, fontWeight: '600' },
  priceBold: { fontSize: 17, fontWeight: '800', color: colors.text },
  freeTag: { fontSize: 14, color: colors.success, fontWeight: '700' },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 8,
  },
  freeHint: { fontSize: 12, color: colors.accent, marginTop: 8, fontWeight: '600' },
  footer: {
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptyDesc: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
});

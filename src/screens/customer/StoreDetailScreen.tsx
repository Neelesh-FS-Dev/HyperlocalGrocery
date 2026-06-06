/**
 * Store detail — live store header, category filter, product grid with cart
 * controls and a floating cart bar.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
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
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { ProductCard } from '../../components/shared/ProductCard';
import { Badge } from '../../components/ui/Badge';
import { SkeletonList } from '../../components/ui/Skeleton';
import { formatCurrency } from '../../utils/formatCurrency';
import { useInventory } from '../../hooks/useInventory';
import { useCart } from '../../hooks/useCart';
import { subscribeStore } from '../../services/storeService';
import { Store } from '../../types';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;
type Route = RouteProp<CustomerStackParamList, 'StoreDetail'>;

export const StoreDetailScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const { storeId } = params;

  // Live store header (open/close, rating) via onSnapshot.
  const [store, setStore] = useState<Store | null>(null);
  useEffect(
    () => subscribeStore(storeId, setStore),
    [storeId],
  );

  const { products, loading } = useInventory(storeId);
  const cart = useCart();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(products.map(p => p.category))),
    [products],
  );

  const visible = activeCategory
    ? products.filter(p => p.category === activeCategory)
    : products;

  const cartForThisStore = cart.storeId === storeId ? cart.itemCount : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.storeName} numberOfLines={1}>
            {store?.name ?? t('common.loading')}
          </Text>
          <View style={styles.metaRow}>
            <Icon name="star" size={14} color={colors.accent} />
            <Text style={styles.metaText}>
              {store && store.rating > 0 ? store.rating.toFixed(1) : 'New'}
            </Text>
            {store?.distanceKm != null && (
              <Text style={styles.metaText}>
                · {store.distanceKm.toFixed(1)} {t('common.km')}
              </Text>
            )}
          </View>
        </View>
        <Badge
          label={store?.isOpen ? t('customer.open') : t('customer.closed')}
          tone={store?.isOpen ? 'success' : 'error'}
        />
      </View>

      {/* Category tabs */}
      {categories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}>
          <Pressable
            onPress={() => setActiveCategory(null)}
            style={[styles.tab, !activeCategory && styles.tabActive]}>
            <Text style={[styles.tabText, !activeCategory && styles.tabTextActive]}>
              All
            </Text>
          </Pressable>
          {categories.map(cat => {
            const active = activeCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setActiveCategory(cat)}
                style={[styles.tab, active && styles.tabActive]}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {loading ? (
        <SkeletonList count={6} itemHeight={120} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={p => p.id}
          numColumns={2}
          columnWrapperStyle={styles.column}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              quantity={cart.quantityOf(item.id)}
              onAdd={() =>
                store && cart.addToCart(storeId, store.name, item)
              }
              onIncrement={() => cart.increment(item.id)}
              onDecrement={() => cart.decrement(item.id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="package-variant" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No products available</Text>
            </View>
          }
        />
      )}

      {/* Floating cart bar */}
      {cartForThisStore > 0 && (
        <Pressable
          style={styles.cartBar}
          onPress={() => navigation.navigate('CustomerHome', {
            screen: 'Shop',
            params: { screen: 'Cart' },
          })}>
          <View>
            <Text style={styles.cartCount}>
              {t('customer.itemsInCart', { count: cartForThisStore })}
            </Text>
            <Text style={styles.cartTotal}>{formatCurrency(cart.subtotal)}</Text>
          </View>
          <View style={styles.cartCta}>
            <Text style={styles.cartCtaText}>{t('customer.goToCart')}</Text>
            <Icon name="arrow-right" size={20} color={colors.white} />
          </View>
        </Pressable>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerInfo: { flex: 1 },
  storeName: { fontSize: 18, fontWeight: '800', color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  metaText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  tabs: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  tabTextActive: { color: colors.white },
  grid: { padding: 10, paddingBottom: 100 },
  column: { justifyContent: 'space-between' },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
  cartBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cartCount: { color: colors.primaryLight, fontSize: 12, fontWeight: '600' },
  cartTotal: { color: colors.white, fontSize: 16, fontWeight: '800' },
  cartCta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cartCtaText: { color: colors.white, fontSize: 15, fontWeight: '700' },
});

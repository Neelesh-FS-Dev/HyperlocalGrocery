/**
 * Owner order management — real-time orders split across Pending / Active /
 * Completed tabs, with accept / reject / pack actions. Packing flips status to
 * `packed`; a Cloud Function then auto-assigns the nearest available agent.
 */
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { Order, OrderStatus } from '../../types';
import { OrderCard } from '../../components/shared/OrderCard';
import { Button } from '../../components/ui/Button';
import { SkeletonList } from '../../components/ui/Skeleton';
import { useAuthStore } from '../../store/authStore';
import { useOrders } from '../../hooks/useOrders';
import {
  acceptOrder,
  rejectOrder,
  packOrder,
  markOutForDelivery,
} from '../../services/orderService';

type TabKey = 'pending' | 'active' | 'completed';

const TAB_STATUSES: Record<TabKey, OrderStatus[]> = {
  pending: ['placed'],
  active: ['accepted', 'packed', 'out_for_delivery'],
  completed: ['delivered', 'cancelled'],
};

export const OrderManagementScreen: React.FC = () => {
  const { t } = useTranslation();
  const storeId = useAuthStore(s => s.storeId);
  const { orders, loading } = useOrders({ role: 'owner', storeId });
  const [tab, setTab] = useState<TabKey>('pending');

  const filtered = useMemo(
    () => orders.filter(o => TAB_STATUSES[tab].includes(o.status)),
    [orders, tab],
  );

  const runAction = async (fn: () => Promise<void>, successKey: string) => {
    try {
      await fn();
      Toast.show({ type: 'success', text1: t(successKey) });
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    }
  };

  const renderFooter = (order: Order) => {
    if (order.status === 'placed') {
      return (
        <View style={styles.actionRow}>
          <Button
            label={t('owner.reject')}
            variant="outline"
            fullWidth={false}
            style={styles.actionBtn}
            onPress={() => runAction(() => rejectOrder(order.id), 'toast.orderRejected')}
          />
          <Button
            label={t('owner.accept')}
            fullWidth={false}
            style={styles.actionBtn}
            onPress={() => runAction(() => acceptOrder(order.id), 'toast.orderAccepted')}
          />
        </View>
      );
    }
    if (order.status === 'accepted') {
      return (
        <Button
          label={t('owner.pack')}
          icon="package-variant-closed"
          onPress={() => runAction(() => packOrder(order.id), 'status.packed')}
        />
      );
    }
    if (order.status === 'packed') {
      return (
        <Button
          label={t('status.out_for_delivery')}
          icon="bike-fast"
          onPress={() =>
            runAction(() => markOutForDelivery(order.id), 'status.out_for_delivery')
          }
        />
      );
    }
    return null;
  };

  const TABS: { key: TabKey; label: string }[] = [
    { key: 'pending', label: t('owner.pending') },
    { key: 'active', label: t('owner.active') },
    { key: 'completed', label: t('owner.completed') },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('owner.orders')}</Text>

      <View style={styles.tabs}>
        {TABS.map(tb => {
          const active = tab === tb.key;
          const count = orders.filter(o =>
            TAB_STATUSES[tb.key].includes(o.status),
          ).length;
          return (
            <Pressable
              key={tb.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setTab(tb.key)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tb.label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <SkeletonList count={4} itemHeight={150} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={o => o.id}
          renderItem={({ item }) => (
            <OrderCard order={item} showCustomer footer={renderFooter(item)} />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No orders in this tab</Text>
            </View>
          }
        />
      )}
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
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 4 },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { color: colors.white },
  list: { paddingVertical: 8, paddingBottom: 24 },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1 },
  empty: { alignItems: 'center', padding: 48 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
});

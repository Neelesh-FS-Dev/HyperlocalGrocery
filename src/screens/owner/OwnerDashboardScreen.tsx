/**
 * Owner dashboard — today's stats, store open/close toggle, low-stock alerts
 * and quick navigation.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Switch } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { OwnerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Card } from '../../components/ui/Card';
import { formatCurrency } from '../../utils/formatCurrency';
import { todayKey } from '../../utils/dateHelpers';
import { useAuthStore } from '../../store/authStore';
import { useOrders } from '../../hooks/useOrders';
import { useInventory } from '../../hooks/useInventory';
import { subscribeStore, setStoreOpen } from '../../services/storeService';
import { Store } from '../../types';

type Nav = NativeStackNavigationProp<OwnerStackParamList>;

export const OwnerDashboardScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const storeId = useAuthStore(s => s.storeId);
  const user = useAuthStore(s => s.user);

  const { orders } = useOrders({ role: 'owner', storeId });
  const { lowStock } = useInventory(storeId);
  const [store, setStore] = useState<Store | null>(null);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    if (!storeId) return;
    return subscribeStore(storeId, setStore);
  }, [storeId]);

  const stats = useMemo(() => {
    const today = todayKey();
    const todays = orders.filter(o => o.deliverySlot?.date === today);
    const revenue = todays
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const pending = orders.filter(o => o.status === 'placed').length;
    return { count: todays.length, revenue, pending };
  }, [orders]);

  const handleToggle = async (value: boolean) => {
    if (!storeId) return;
    setToggling(true);
    try {
      await setStoreOpen(storeId, value);
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    } finally {
      setToggling(false);
    }
  };

  const StatCard = ({
    icon,
    label,
    value,
    color,
  }: {
    icon: string;
    label: string;
    value: string;
    color: string;
  }) => (
    <Card style={styles.statCard}>
      <Icon name={icon} size={26} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.greeting}>Hi, {user?.name ?? 'Owner'} 👋</Text>
        <Text style={styles.storeName}>{store?.name}</Text>

        {/* Open/close toggle */}
        <Card style={[styles.toggleCard, store?.isOpen ? styles.open : styles.closed]}>
          <View style={styles.flex}>
            <Text style={styles.toggleTitle}>
              {store?.isOpen ? t('owner.storeOpen') : t('owner.storeClosed')}
            </Text>
            <Text style={styles.toggleSub}>
              {store?.isOpen
                ? 'Customers can place orders'
                : 'You are not accepting orders'}
            </Text>
          </View>
          <Switch
            value={!!store?.isOpen}
            onValueChange={handleToggle}
            disabled={toggling || !storeId}
            color={colors.primary}
          />
        </Card>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard
            icon="clipboard-list"
            label={t('owner.todaysOrders')}
            value={String(stats.count)}
            color={colors.primary}
          />
          <StatCard
            icon="cash"
            label={t('owner.revenue')}
            value={formatCurrency(stats.revenue)}
            color={colors.accent}
          />
          <StatCard
            icon="timer-sand"
            label={t('owner.pending')}
            value={String(stats.pending)}
            color={colors.info}
          />
        </View>

        {/* Low stock */}
        <Card style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>{t('owner.lowStockAlerts')}</Text>
            <Icon name="alert-circle-outline" size={20} color={colors.warning} />
          </View>
          {lowStock.length === 0 ? (
            <Text style={styles.emptyText}>All products well stocked ✅</Text>
          ) : (
            lowStock.map(p => (
              <View key={p.id} style={styles.lowRow}>
                <Text style={styles.lowName} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={styles.lowStock}>
                  {t('customer.lowStock', { count: p.stock })}
                </Text>
              </View>
            ))
          )}
        </Card>

        {/* Quick nav */}
        <View style={styles.quickRow}>
          <QuickNav
            icon="clipboard-list"
            label={t('owner.orders')}
            onPress={() => navigation.navigate('OwnerHome', { screen: 'OrderManagement' })}
          />
          <QuickNav
            icon="package-variant"
            label={t('owner.inventory')}
            onPress={() => navigation.navigate('OwnerHome', { screen: 'Inventory' })}
          />
          <QuickNav
            icon="clock-outline"
            label={t('owner.slotSettings')}
            onPress={() => navigation.navigate('OwnerHome', { screen: 'SlotSettings' })}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const QuickNav = ({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) => (
  <Card style={styles.quickCard} onPress={onPress}>
    <Icon name={icon} size={28} color={colors.primary} />
    <Text style={styles.quickLabel}>{label}</Text>
  </Card>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { padding: 12, gap: 12, paddingBottom: 24 },
  greeting: { fontSize: 16, color: colors.textSecondary, paddingHorizontal: 4 },
  storeName: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  toggleCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  open: { borderLeftWidth: 4, borderLeftColor: colors.success },
  closed: { borderLeftWidth: 4, borderLeftColor: colors.error },
  toggleTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  toggleSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 16 },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textSecondary, textAlign: 'center' },
  section: {},
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  emptyText: { fontSize: 14, color: colors.textSecondary },
  lowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  lowName: { fontSize: 14, color: colors.text, flex: 1, marginRight: 8 },
  lowStock: { fontSize: 13, color: colors.warning, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickCard: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 18 },
  quickLabel: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
});

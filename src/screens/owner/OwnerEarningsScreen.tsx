/**
 * Owner earnings — revenue summary from delivered orders plus a list of recent
 * completed orders.
 */
import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { colors } from '../../constants/colors';
import { Card } from '../../components/ui/Card';
import { formatCurrency } from '../../utils/formatCurrency';
import { todayKey } from '../../utils/dateHelpers';
import { formatTimestamp } from '../../utils/dateHelpers';
import { useAuthStore } from '../../store/authStore';
import { useOrders } from '../../hooks/useOrders';

export const OwnerEarningsScreen: React.FC = () => {
  const { t } = useTranslation();
  const storeId = useAuthStore(s => s.storeId);
  const { orders } = useOrders({ role: 'owner', storeId });

  const delivered = useMemo(
    () => orders.filter(o => o.status === 'delivered'),
    [orders],
  );

  const summary = useMemo(() => {
    const total = delivered.reduce((s, o) => s + o.totalAmount, 0);
    const today = delivered
      .filter(o => o.deliverySlot?.date === todayKey())
      .reduce((s, o) => s + o.totalAmount, 0);
    const avg = delivered.length ? total / delivered.length : 0;
    return { total, today, avg, count: delivered.length };
  }, [delivered]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('owner.earnings')}</Text>

      <FlatList
        data={delivered}
        keyExtractor={o => o.id}
        ListHeaderComponent={
          <View style={styles.summaryWrap}>
            <Card style={[styles.heroCard]}>
              <Text style={styles.heroLabel}>{t('owner.revenue')}</Text>
              <Text style={styles.heroValue}>{formatCurrency(summary.total)}</Text>
              <Text style={styles.heroSub}>
                {summary.count} {t('owner.completed').toLowerCase()} orders
              </Text>
            </Card>
            <View style={styles.miniRow}>
              <Card style={styles.miniCard}>
                <Icon name="calendar-today" size={22} color={colors.primary} />
                <Text style={styles.miniValue}>{formatCurrency(summary.today)}</Text>
                <Text style={styles.miniLabel}>Today</Text>
              </Card>
              <Card style={styles.miniCard}>
                <Icon name="chart-line" size={22} color={colors.accent} />
                <Text style={styles.miniValue}>{formatCurrency(summary.avg)}</Text>
                <Text style={styles.miniLabel}>Avg order</Text>
              </Card>
            </View>
            <Text style={styles.listTitle}>Recent orders</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.rowId}>#{item.id.slice(0, 6).toUpperCase()}</Text>
              <Text style={styles.rowTime}>{formatTimestamp(item.createdAt)}</Text>
            </View>
            <Text style={styles.rowAmount}>{formatCurrency(item.totalAmount)}</Text>
          </View>
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="cash-remove" size={56} color={colors.textMuted} />
            <Text style={styles.emptyText}>No earnings yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  list: { paddingBottom: 24 },
  summaryWrap: { paddingHorizontal: 12, gap: 12 },
  heroCard: { backgroundColor: colors.primary, alignItems: 'center', paddingVertical: 22 },
  heroLabel: { color: colors.primaryLight, fontSize: 14, fontWeight: '600' },
  heroValue: { color: colors.white, fontSize: 34, fontWeight: '900', marginTop: 4 },
  heroSub: { color: colors.primaryLight, fontSize: 12, marginTop: 4 },
  miniRow: { flexDirection: 'row', gap: 12 },
  miniCard: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 16 },
  miniValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  miniLabel: { fontSize: 12, color: colors.textSecondary },
  listTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  rowId: { fontSize: 14, fontWeight: '700', color: colors.text },
  rowTime: { fontSize: 12, color: colors.textMuted },
  rowAmount: { fontSize: 16, fontWeight: '800', color: colors.primary },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
});

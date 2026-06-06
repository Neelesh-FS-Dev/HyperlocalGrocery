/**
 * Agent earnings — total earned (from the user doc) plus a list of completed
 * deliveries with the per-delivery payout.
 */
import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { Card } from '../../components/ui/Card';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatTimestamp, todayKey } from '../../utils/dateHelpers';
import { useAuthStore } from '../../store/authStore';
import { useOrders } from '../../hooks/useOrders';

export const AgentEarningsScreen: React.FC = () => {
  const { t } = useTranslation();
  const user = useAuthStore(s => s.user);
  const { orders } = useOrders({ role: 'agent', agentId: user?.uid });

  const delivered = useMemo(
    () => orders.filter(o => o.status === 'delivered'),
    [orders],
  );

  const todayCount = useMemo(
    () => delivered.filter(o => o.deliverySlot?.date === todayKey()).length,
    [delivered],
  );

  const total =
    user?.totalEarnings ?? delivered.length * config.AGENT_EARNING_PER_DELIVERY;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('agent.earnings')}</Text>

      <FlatList
        data={delivered}
        keyExtractor={o => o.id}
        ListHeaderComponent={
          <View style={styles.summaryWrap}>
            <Card style={styles.heroCard}>
              <Text style={styles.heroLabel}>{t('agent.totalEarnings')}</Text>
              <Text style={styles.heroValue}>{formatCurrency(total)}</Text>
            </Card>
            <View style={styles.miniRow}>
              <Card style={styles.miniCard}>
                <Icon name="moped" size={22} color={colors.primary} />
                <Text style={styles.miniValue}>{delivered.length}</Text>
                <Text style={styles.miniLabel}>{t('agent.deliveries')}</Text>
              </Card>
              <Card style={styles.miniCard}>
                <Icon name="calendar-today" size={22} color={colors.accent} />
                <Text style={styles.miniValue}>{todayCount}</Text>
                <Text style={styles.miniLabel}>Today</Text>
              </Card>
            </View>
            <Text style={styles.listTitle}>Completed deliveries</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Icon name="check-circle" size={22} color={colors.success} />
            <View style={styles.flex}>
              <Text style={styles.rowId}>
                #{item.id.slice(0, 6).toUpperCase()}
              </Text>
              <Text style={styles.rowTime}>{formatTimestamp(item.updatedAt)}</Text>
            </View>
            <Text style={styles.rowAmount}>
              +{formatCurrency(config.AGENT_EARNING_PER_DELIVERY)}
            </Text>
          </View>
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="cash-remove" size={56} color={colors.textMuted} />
            <Text style={styles.emptyText}>No deliveries yet</Text>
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
  miniRow: { flexDirection: 'row', gap: 12 },
  miniCard: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 16 },
  miniValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  miniLabel: { fontSize: 12, color: colors.textSecondary },
  listTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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

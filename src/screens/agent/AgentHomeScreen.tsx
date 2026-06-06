/**
 * Agent home — availability toggle and the list of assigned orders. Tapping a
 * delivery opens the active-delivery flow.
 */
import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Switch } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { AgentStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { Card } from '../../components/ui/Card';
import { Badge, statusColor } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SkeletonList } from '../../components/ui/Skeleton';
import { formatCurrency } from '../../utils/formatCurrency';
import { useAuthStore } from '../../store/authStore';
import { useOrders } from '../../hooks/useOrders';
import { setAgentAvailability } from '../../services/authService';
import { markOutForDelivery } from '../../services/orderService';

type Nav = NativeStackNavigationProp<AgentStackParamList>;

export const AgentHomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const updateUser = useAuthStore(s => s.updateUser);
  const { orders, loading } = useOrders({ role: 'agent', agentId: user?.uid });

  const [available, setAvailable] = useState(!!user?.isAvailable);

  useEffect(() => setAvailable(!!user?.isAvailable), [user?.isAvailable]);

  const active = orders.filter(o =>
    ['packed', 'out_for_delivery'].includes(o.status),
  );

  const toggleAvailability = async (value: boolean) => {
    if (!user) return;
    setAvailable(value);
    updateUser({ isAvailable: value });
    try {
      await setAgentAvailability(user.uid, value);
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    }
  };

  const acceptDelivery = async (orderId: string) => {
    try {
      await markOutForDelivery(orderId);
      navigation.navigate('ActiveDelivery', { orderId });
    } catch {
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t('agent.home')}</Text>
      </View>

      {/* Availability */}
      <Card
        style={[styles.toggleCard, available ? styles.online : styles.offline]}>
        <View style={styles.flex}>
          <Text style={styles.toggleTitle}>
            {available ? t('agent.online') : t('agent.offline')}
          </Text>
          <Text style={styles.toggleSub}>
            {available
              ? 'You will receive new deliveries'
              : 'Go online to start delivering'}
          </Text>
        </View>
        <Switch
          value={available}
          onValueChange={toggleAvailability}
          color={colors.primary}
        />
      </Card>

      <Text style={styles.sectionTitle}>{t('agent.assignedOrders')}</Text>

      {loading ? (
        <SkeletonList count={3} itemHeight={160} />
      ) : (
        <FlatList
          data={active}
          keyExtractor={o => o.id}
          renderItem={({ item }) => (
            <Card style={styles.orderCard}>
              <View style={styles.orderHead}>
                <Text style={styles.orderId}>
                  #{item.id.slice(0, 6).toUpperCase()}
                </Text>
                <Badge
                  label={t(`status.${item.status}`)}
                  color={statusColor(item.status)}
                />
              </View>

              <View style={styles.leg}>
                <Icon name="storefront" size={18} color={colors.primary} />
                <Text style={styles.legText} numberOfLines={1}>
                  {item.storeName}
                </Text>
              </View>
              <View style={styles.leg}>
                <Icon name="map-marker" size={18} color={colors.accent} />
                <Text style={styles.legText} numberOfLines={2}>
                  {item.deliveryAddress.line1}, {item.deliveryAddress.city}
                </Text>
              </View>

              <View style={styles.orderFooter}>
                <View style={styles.metaCol}>
                  <Text style={styles.metaLabel}>
                    {item.items.length} items · Earn
                  </Text>
                  <Text style={styles.earn}>
                    {formatCurrency(config.AGENT_EARNING_PER_DELIVERY)}
                  </Text>
                </View>
                {item.status === 'out_for_delivery' ? (
                  <Button
                    label={t('agent.activeDelivery')}
                    fullWidth={false}
                    style={styles.cta}
                    onPress={() =>
                      navigation.navigate('ActiveDelivery', { orderId: item.id })
                    }
                  />
                ) : (
                  <Button
                    label={t('agent.acceptDelivery')}
                    fullWidth={false}
                    style={styles.cta}
                    onPress={() => acceptDelivery(item.id)}
                  />
                )}
              </View>
            </Card>
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="bike" size={56} color={colors.textMuted} />
              <Text style={styles.emptyText}>{t('agent.noDeliveries')}</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  headerRow: { paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 12,
  },
  online: { borderLeftWidth: 4, borderLeftColor: colors.success },
  offline: { borderLeftWidth: 4, borderLeftColor: colors.textMuted },
  toggleTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  toggleSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
  },
  list: { paddingBottom: 24 },
  orderCard: { marginHorizontal: 12, marginVertical: 6, gap: 8 },
  orderHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: { fontSize: 15, fontWeight: '800', color: colors.text },
  leg: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  legText: { flex: 1, fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  orderFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaCol: {},
  metaLabel: { fontSize: 11, color: colors.textMuted },
  earn: { fontSize: 18, fontWeight: '800', color: colors.primary },
  cta: { minWidth: 150 },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
});

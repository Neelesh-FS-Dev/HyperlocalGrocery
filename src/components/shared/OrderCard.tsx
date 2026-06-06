/**
 * Order summary card used across customer history, owner orders and agent
 * deliveries. Optional action buttons render in a footer.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Order } from '../../types';
import { colors } from '../../constants/colors';
import { Card } from '../ui/Card';
import { Badge, statusColor } from '../ui/Badge';
import { formatCurrency } from '../../utils/formatCurrency';
import { timeAgo, labelForDateKey } from '../../utils/dateHelpers';
import { getSlotDefinition } from '../../constants/slots';

interface OrderCardProps {
  order: Order;
  onPress?: () => void;
  footer?: React.ReactNode;
  showCustomer?: boolean;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onPress,
  footer,
  showCustomer = false,
}) => {
  const { t } = useTranslation();
  const itemSummary = order.items
    .map(i => `${i.name} ×${i.quantity}`)
    .join(', ');
  const slotDef = getSlotDefinition(order.deliverySlot.slot);

  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleCol}>
          <Text style={styles.id}>#{order.id.slice(0, 6).toUpperCase()}</Text>
          <Text style={styles.time}>{timeAgo(order.createdAt)}</Text>
        </View>
        <Badge
          label={t(`status.${order.status}`)}
          color={statusColor(order.status)}
        />
      </View>

      {showCustomer && order.customerName ? (
        <View style={styles.lineRow}>
          <Icon name="account" size={15} color={colors.textSecondary} />
          <Text style={styles.lineText}>{order.customerName}</Text>
        </View>
      ) : (
        <View style={styles.lineRow}>
          <Icon name="storefront" size={15} color={colors.textSecondary} />
          <Text style={styles.lineText} numberOfLines={1}>
            {order.storeName ?? 'Store'}
          </Text>
        </View>
      )}

      <Text style={styles.items} numberOfLines={2}>
        {itemSummary}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.meta}>
          <Icon name="clock-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.metaText}>
            {labelForDateKey(order.deliverySlot.date)} · {slotDef.label}
          </Text>
        </View>
        <Text style={styles.amount}>{formatCurrency(order.totalAmount)}</Text>
      </View>

      {footer && <View style={styles.footer}>{footer}</View>}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 6, gap: 6 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleCol: {},
  id: { fontSize: 15, fontWeight: '700', color: colors.text },
  time: { fontSize: 12, color: colors.textMuted },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  lineText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  items: { fontSize: 13, color: colors.text, lineHeight: 18 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  amount: { fontSize: 16, fontWeight: '800', color: colors.primary },
  footer: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 10,
  },
});

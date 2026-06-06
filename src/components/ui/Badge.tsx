/**
 * Small status / count badge. `tone` maps to a semantic colour, or pass an
 * explicit `color`.
 */
import React from 'react';
import { StyleSheet, Text, View, StyleProp, ViewStyle } from 'react-native';
import { colors } from '../../constants/colors';
import { OrderStatus } from '../../types';

type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'accent';

interface BadgeProps {
  label: string;
  tone?: Tone;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const toneColor: Record<Tone, string> = {
  success: colors.success,
  warning: colors.warning,
  error: colors.error,
  info: colors.info,
  neutral: colors.textSecondary,
  accent: colors.accent,
};

export const Badge: React.FC<BadgeProps> = ({
  label,
  tone = 'neutral',
  color,
  style,
}) => {
  const bg = color ?? toneColor[tone];
  return (
    <View style={[styles.badge, { backgroundColor: `${bg}22` }, style]}>
      <Text style={[styles.text, { color: bg }]}>{label}</Text>
    </View>
  );
};

/** Maps an order status to its themed badge colour. */
export const statusColor = (status: OrderStatus): string => {
  switch (status) {
    case 'placed':
      return colors.statusPlaced;
    case 'accepted':
      return colors.statusAccepted;
    case 'packed':
      return colors.statusPacked;
    case 'out_for_delivery':
      return colors.statusOutForDelivery;
    case 'delivered':
      return colors.statusDelivered;
    case 'cancelled':
      return colors.statusCancelled;
    default:
      return colors.textSecondary;
  }
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 11, fontWeight: '700' },
});

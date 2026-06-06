/**
 * Store list card — name, rating, distance, open/closed status and a delivery
 * ETA estimate.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { Store } from '../../types';
import { colors } from '../../constants/colors';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface StoreCardProps {
  store: Store;
  onPress: () => void;
}

/** Rough ETA based on distance (3 min/km + 10 min handling). */
const etaMinutes = (distanceKm?: number): number =>
  Math.max(15, Math.round((distanceKm ?? 1) * 3 + 10));

export const StoreCard: React.FC<StoreCardProps> = ({ store, onPress }) => {
  const { t } = useTranslation();
  return (
    <Card onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Icon name="storefront" size={28} color={colors.primary} />
        </View>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={1}>
              {store.name}
            </Text>
            <Badge
              label={store.isOpen ? t('customer.open') : t('customer.closed')}
              tone={store.isOpen ? 'success' : 'error'}
            />
          </View>
          <Text style={styles.address} numberOfLines={1}>
            {store.address}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.meta}>
              <Icon name="star" size={14} color={colors.accent} />
              <Text style={styles.metaText}>
                {store.rating > 0 ? store.rating.toFixed(1) : 'New'}
              </Text>
            </View>
            <View style={styles.dot} />
            <View style={styles.meta}>
              <Icon name="map-marker" size={14} color={colors.textSecondary} />
              <Text style={styles.metaText}>
                {(store.distanceKm ?? 0).toFixed(1)} {t('common.km')}
              </Text>
            </View>
            <View style={styles.dot} />
            <View style={styles.meta}>
              <Icon name="clock-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.metaText}>
                {etaMinutes(store.distanceKm)} {t('common.min')}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, marginVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  address: { fontSize: 13, color: colors.textSecondary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
  },
});

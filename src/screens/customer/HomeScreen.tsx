/**
 * Customer home — location bar, search entry, category chips and a list of
 * nearby open stores (geohash query, pull-to-refresh).
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { Category } from '../../types';
import { CategoryChips } from '../../components/shared/CategoryChips';
import { StoreCard } from '../../components/shared/StoreCard';
import { SkeletonList } from '../../components/ui/Skeleton';
import { useLocation } from '../../hooks/useLocation';
import { useNearbyStores } from '../../hooks/useNearbyStores';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

export const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { coords, label, loading: locating, detectLocation } = useLocation();
  const { stores, loading, refreshing, refresh } = useNearbyStores(
    coords,
    config.DEFAULT_SEARCH_RADIUS_KM,
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Get a location on first mount if we don't already have one.
  useEffect(() => {
    if (!coords) detectLocation();
  }, [coords, detectLocation]);

  const filtered = selectedCategory
    ? stores.filter(s => s.categories?.includes(selectedCategory))
    : stores;

  const handleSelectCategory = useCallback((cat: Category | null) => {
    setSelectedCategory(cat?.id ?? null);
  }, []);

  const Header = (
    <View>
      <CategoryChips
        selected={selectedCategory}
        onSelect={handleSelectCategory}
      />
      <Text style={styles.sectionTitle}>{t('customer.nearbyStores')}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          hitSlop={8}>
          <Icon name="menu" size={26} color={colors.text} />
        </Pressable>
        <Pressable style={styles.locationBtn} onPress={detectLocation}>
          <Icon name="map-marker" size={18} color={colors.primary} />
          <View style={styles.locationText}>
            <Text style={styles.deliverTo}>{t('customer.deliverTo')}</Text>
            <Text style={styles.locationLabel} numberOfLines={1}>
              {locating ? t('common.loading') : label}
            </Text>
          </View>
          <Icon name="chevron-down" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Search bar */}
      <Pressable
        style={styles.searchBar}
        onPress={() => navigation.navigate('ProductSearch', {})}>
        <Icon name="magnify" size={22} color={colors.textMuted} />
        <Text style={styles.searchPlaceholder}>
          {t('customer.searchPlaceholder')}
        </Text>
      </Pressable>

      {loading && stores.length === 0 ? (
        <View style={styles.skeleton}>
          <SkeletonList count={5} itemHeight={84} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={s => s.id}
          ListHeaderComponent={Header}
          renderItem={({ item }) => (
            <StoreCard
              store={item}
              onPress={() =>
                navigation.navigate('StoreDetail', { storeId: item.id })
              }
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="store-off" size={56} color={colors.textMuted} />
              <Text style={styles.emptyText}>
                {t('customer.noStores', {
                  radius: config.DEFAULT_SEARCH_RADIUS_KM,
                })}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  locationBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: { flex: 1 },
  deliverTo: { fontSize: 11, color: colors.textMuted },
  locationLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchPlaceholder: { color: colors.textMuted, fontSize: 15 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
  },
  list: { paddingBottom: 24 },
  skeleton: { marginTop: 16 },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyText: { color: colors.textSecondary, textAlign: 'center', fontSize: 15 },
});

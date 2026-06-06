/**
 * Inventory — products grouped by category, search/filter, inline stock edit,
 * availability toggle and a FAB to add a product.
 */
import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FAB, Switch } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Toast from 'react-native-toast-message';

import { OwnerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Product } from '../../types';
import { Input } from '../../components/ui/Input';
import { SkeletonList } from '../../components/ui/Skeleton';
import { formatCurrency } from '../../utils/formatCurrency';
import { useAuthStore } from '../../store/authStore';
import { useInventory } from '../../hooks/useInventory';

type Nav = NativeStackNavigationProp<OwnerStackParamList>;

export const InventoryScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const storeId = useAuthStore(s => s.storeId);
  const { products, loading, editStock, toggleAvailability } =
    useInventory(storeId);
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const filtered = query.trim()
      ? products.filter(p =>
          p.name.toLowerCase().includes(query.trim().toLowerCase()),
        )
      : products;
    const map: Record<string, Product[]> = {};
    for (const p of filtered) (map[p.category] ??= []).push(p);
    return Object.entries(map).map(([title, data]) => ({ title, data }));
  }, [products, query]);

  const changeStock = (p: Product, delta: number) => {
    const next = Math.max(0, p.stock + delta);
    editStock(p.id, next).catch(() =>
      Toast.show({ type: 'error', text1: t('toast.somethingWrong') }),
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('owner.inventory')}</Text>
      <View style={styles.searchWrap}>
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder={t('common.search')}
          left={undefined}
        />
      </View>

      {loading ? (
        <SkeletonList count={6} itemHeight={72} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={p => p.id}
          renderSectionHeader={({ section }) => (
            <Text style={styles.sectionHeader}>{section.title}</Text>
          )}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Image
                source={{
                  uri:
                    item.imageUrl ||
                    'https://via.placeholder.com/64x64.png?text=Item',
                }}
                style={styles.thumb}
              />
              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.meta}>
                  {item.unit} · {formatCurrency(item.price)}
                </Text>
              </View>

              <View style={styles.stockControls}>
                <Pressable onPress={() => changeStock(item, -1)} hitSlop={6}>
                  <Icon name="minus-circle-outline" size={24} color={colors.primary} />
                </Pressable>
                <Text
                  style={[
                    styles.stock,
                    item.stock < 5 && { color: colors.warning },
                  ]}>
                  {item.stock}
                </Text>
                <Pressable onPress={() => changeStock(item, 1)} hitSlop={6}>
                  <Icon name="plus-circle-outline" size={24} color={colors.primary} />
                </Pressable>
              </View>

              <Switch
                value={item.isAvailable}
                onValueChange={v => toggleAvailability(item.id, v)}
                color={colors.primary}
              />
            </View>
          )}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="package-variant" size={56} color={colors.textMuted} />
              <Text style={styles.emptyText}>No products yet</Text>
            </View>
          }
        />
      )}

      <FAB
        icon="plus"
        label={t('owner.addProduct')}
        style={styles.fab}
        color={colors.white}
        onPress={() => navigation.navigate('AddProduct', {})}
      />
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
    paddingTop: 12,
  },
  searchWrap: { paddingHorizontal: 16 },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textSecondary,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary },
  stockControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stock: { minWidth: 26, textAlign: 'center', fontSize: 15, fontWeight: '800', color: colors.text },
  list: { paddingBottom: 100 },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: colors.primary,
  },
});

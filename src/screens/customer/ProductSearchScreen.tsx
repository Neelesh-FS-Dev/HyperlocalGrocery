/**
 * Product search — debounced prefix search across all stores (or a single
 * store when navigated with a storeId). Tapping a result opens its store.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { Input } from '../../components/ui/Input';
import { Product } from '../../types';
import { searchProducts } from '../../services/productService';
import { formatCurrency } from '../../utils/formatCurrency';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;
type Route = RouteProp<CustomerStackParamList, 'ProductSearch'>;

export const ProductSearchScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const storeId = params?.storeId;

  const [term, setTerm] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  // Debounced search.
  useEffect(() => {
    if (term.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const handle = setTimeout(async () => {
      try {
        const res = await searchProducts(term, storeId);
        if (!cancelled) setResults(res);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [term, storeId]);

  const showEmpty = useMemo(
    () => term.trim().length >= 2 && !loading && results.length === 0,
    [term, loading, results],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.searchRow}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.inputWrap}>
          <Input
            value={term}
            onChangeText={setTerm}
            placeholder={t('customer.searchPlaceholder')}
            autoFocus
          />
        </View>
      </View>

      {loading && (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      )}

      <FlatList
        data={results}
        keyExtractor={(p, i) => `${p.storeId}-${p.id}-${i}`}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() =>
              item.storeId &&
              navigation.navigate('StoreDetail', { storeId: item.storeId })
            }>
            <Image
              source={{
                uri:
                  item.imageUrl ||
                  'https://via.placeholder.com/80x80.png?text=Item',
              }}
              style={styles.thumb}
            />
            <View style={styles.rowInfo}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.unit}>{item.unit}</Text>
            </View>
            <Text style={styles.price}>{formatCurrency(item.price)}</Text>
          </Pressable>
        )}
        ListEmptyComponent={
          showEmpty ? (
            <View style={styles.empty}>
              <Icon name="magnify-close" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No products found</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  inputWrap: { flex: 1 },
  loader: { marginTop: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  rowInfo: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  unit: { fontSize: 12, color: colors.textSecondary },
  price: { fontSize: 15, fontWeight: '700', color: colors.primary },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
});

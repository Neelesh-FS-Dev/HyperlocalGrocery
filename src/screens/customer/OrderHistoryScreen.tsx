/**
 * Customer order history — live list of the user's orders, newest first.
 */
import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../constants/colors';
import { OrderCard } from '../../components/shared/OrderCard';
import { SkeletonList } from '../../components/ui/Skeleton';
import { useOrders } from '../../hooks/useOrders';
import { useAuthStore } from '../../store/authStore';

type Nav = NativeStackNavigationProp<CustomerStackParamList>;

export const OrderHistoryScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const { orders, loading } = useOrders({
    role: 'customer',
    customerId: user?.uid,
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{t('customer.orderHistory')}</Text>
      {loading ? (
        <SkeletonList count={5} itemHeight={140} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={o => o.id}
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              onPress={() =>
                navigation.navigate('OrderTracking', { orderId: item.id })
              }
            />
          )}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Icon name="receipt" size={64} color={colors.textMuted} />
              <Text style={styles.emptyText}>{t('customer.noOrders')}</Text>
            </View>
          }
        />
      )}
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
    paddingVertical: 12,
  },
  list: { paddingBottom: 24 },
  empty: { alignItems: 'center', padding: 64, gap: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 15 },
});

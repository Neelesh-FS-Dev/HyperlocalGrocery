/**
 * Product grid card with image, price, unit, stock badge and +/- cart controls.
 */
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Product } from '../../types';
import { colors } from '../../constants/colors';
import { formatCurrency, discountPercent } from '../../utils/formatCurrency';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

const PLACEHOLDER =
  'https://via.placeholder.com/200x200.png?text=Product';

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantity,
  onAdd,
  onIncrement,
  onDecrement,
}) => {
  const { t } = useTranslation();
  const outOfStock = product.stock <= 0 || !product.isAvailable;
  const discount = discountPercent(product.mrp, product.price);

  return (
    <Card style={styles.card} padded={false}>
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: product.imageUrl || PLACEHOLDER }}
          style={styles.image}
          resizeMode="cover"
        />
        {discount > 0 && (
          <Badge
            label={`${discount}% OFF`}
            tone="accent"
            style={styles.discountBadge}
          />
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.unit}>{product.unit}</Text>

        {outOfStock ? (
          <Badge label={t('customer.outOfStock')} tone="error" />
        ) : product.stock < 5 ? (
          <Badge
            label={t('customer.lowStock', { count: product.stock })}
            tone="warning"
          />
        ) : null}

        <View style={styles.footer}>
          <View style={styles.priceCol}>
            <Text style={styles.price}>{formatCurrency(product.price)}</Text>
            {product.mrp > product.price && (
              <Text style={styles.mrp}>{formatCurrency(product.mrp)}</Text>
            )}
          </View>

          {quantity === 0 ? (
            <Pressable
              disabled={outOfStock}
              onPress={onAdd}
              style={[styles.addBtn, outOfStock && styles.addBtnDisabled]}>
              <Text style={styles.addText}>{t('customer.addToCart')}</Text>
            </Pressable>
          ) : (
            <View style={styles.stepper}>
              <Pressable onPress={onDecrement} style={styles.stepBtn} hitSlop={6}>
                <Icon name="minus" size={18} color={colors.primary} />
              </Pressable>
              <Text style={styles.qty}>{quantity}</Text>
              <Pressable
                onPress={onIncrement}
                disabled={quantity >= product.stock}
                style={styles.stepBtn}
                hitSlop={6}>
                <Icon
                  name="plus"
                  size={18}
                  color={
                    quantity >= product.stock ? colors.textMuted : colors.primary
                  }
                />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, overflow: 'hidden' },
  imageWrap: { position: 'relative' },
  image: {
    width: '100%',
    height: 110,
    backgroundColor: colors.background,
  },
  discountBadge: { position: 'absolute', top: 6, left: 6 },
  body: { padding: 10, gap: 4 },
  name: { fontSize: 14, fontWeight: '600', color: colors.text, minHeight: 36 },
  unit: { fontSize: 12, color: colors.textSecondary },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  priceCol: { flexShrink: 1 },
  price: { fontSize: 15, fontWeight: '700', color: colors.text },
  mrp: {
    fontSize: 12,
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  addBtnDisabled: { borderColor: colors.border },
  addText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 8,
    overflow: 'hidden',
  },
  stepBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  qty: {
    minWidth: 22,
    textAlign: 'center',
    fontWeight: '700',
    color: colors.text,
  },
});

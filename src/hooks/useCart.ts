/**
 * Thin convenience hook over the cart store with a Toast-aware add helper.
 */
import { useCallback } from 'react';
import Toast from 'react-native-toast-message';
import i18n from '../i18n';
import { useCartStore } from '../store/cartStore';
import { Product } from '../types';

export const useCart = () => {
  const store = useCartStore();

  const addToCart = useCallback(
    (storeId: string, storeName: string, product: Product) => {
      if (product.stock <= 0 || !product.isAvailable) {
        Toast.show({
          type: 'error',
          text1: i18n.t('customer.outOfStock'),
        });
        return;
      }
      const switched = store.addItem(storeId, storeName, product);
      Toast.show({
        type: 'success',
        text1: switched
          ? `${i18n.t('toast.addedToCart')} (${storeName})`
          : i18n.t('toast.addedToCart'),
      });
    },
    [store],
  );

  return {
    storeId: store.storeId,
    storeName: store.storeName,
    items: store.items,
    selectedSlot: store.selectedSlot,
    itemCount: store.itemCount(),
    subtotal: store.subtotal(),
    deliveryFee: store.deliveryFee(),
    taxes: store.taxes(),
    total: store.total(),
    addToCart,
    increment: store.incrementItem,
    decrement: store.decrementItem,
    remove: store.removeItem,
    setSlot: store.setSlot,
    clear: store.clearCart,
    quantityOf: store.quantityOf,
  };
};

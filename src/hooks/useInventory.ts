/**
 * Hook providing a live product list for a store plus inventory mutations.
 * Used by the customer StoreDetail (read-only) and owner Inventory screens.
 */
import { useEffect, useMemo, useState } from 'react';
import { Product } from '../types';
import {
  subscribeProducts,
  updateStock,
  setAvailability,
} from '../services/productService';

export const useInventory = (storeId: string | null) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubscribe = subscribeProducts(
      storeId,
      list => {
        setProducts(list);
        setLoading(false);
      },
      e => {
        setError(e.message);
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [storeId]);

  /** Products grouped by category for sectioned lists. */
  const byCategory = useMemo(() => {
    const map: Record<string, Product[]> = {};
    for (const p of products) {
      (map[p.category] ??= []).push(p);
    }
    return map;
  }, [products]);

  const lowStock = useMemo(
    () => products.filter(p => p.stock > 0 && p.stock < 5),
    [products],
  );

  const editStock = (productId: string, stock: number) =>
    storeId ? updateStock(storeId, productId, stock) : Promise.resolve();

  const toggleAvailability = (productId: string, isAvailable: boolean) =>
    storeId
      ? setAvailability(storeId, productId, isAvailable)
      : Promise.resolve();

  return {
    products,
    byCategory,
    lowStock,
    loading,
    error,
    editStock,
    toggleAvailability,
  };
};

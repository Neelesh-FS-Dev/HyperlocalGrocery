/**
 * Cart store. A cart is always tied to a single store; adding an item from a
 * different store prompts a reset. Persisted to AsyncStorage so the cart
 * survives app restarts.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CartItem, Product, DeliverySlotSelection } from '../types';
import { config } from '../constants/config';

interface CartState {
  storeId: string | null;
  storeName: string | null;
  items: CartItem[];
  selectedSlot: DeliverySlotSelection | null;

  addItem: (storeId: string, storeName: string, product: Product) => boolean;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  setSlot: (slot: DeliverySlotSelection | null) => void;
  clearCart: () => void;

  // Derived selectors
  itemCount: () => number;
  quantityOf: (productId: string) => number;
  subtotal: () => number;
  deliveryFee: () => number;
  taxes: () => number;
  total: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      storeId: null,
      storeName: null,
      items: [],
      selectedSlot: null,

      addItem: (storeId, storeName, product) => {
        const state = get();
        // Switching stores clears the existing cart.
        if (state.storeId && state.storeId !== storeId) {
          set({
            storeId,
            storeName,
            items: [
              {
                productId: product.id,
                name: product.name,
                price: product.price,
                unit: product.unit,
                imageUrl: product.imageUrl,
                quantity: 1,
                stock: product.stock,
              },
            ],
            selectedSlot: null,
          });
          return true; // signals a store switch occurred
        }

        const existing = state.items.find(i => i.productId === product.id);
        if (existing) {
          if (existing.quantity >= product.stock) return false;
          set({
            items: state.items.map(i =>
              i.productId === product.id
                ? { ...i, quantity: i.quantity + 1, stock: product.stock }
                : i,
            ),
          });
        } else {
          set({
            storeId,
            storeName,
            items: [
              ...state.items,
              {
                productId: product.id,
                name: product.name,
                price: product.price,
                unit: product.unit,
                imageUrl: product.imageUrl,
                quantity: 1,
                stock: product.stock,
              },
            ],
          });
        }
        return false;
      },

      incrementItem: productId =>
        set(state => ({
          items: state.items.map(i =>
            i.productId === productId && i.quantity < i.stock
              ? { ...i, quantity: i.quantity + 1 }
              : i,
          ),
        })),

      decrementItem: productId =>
        set(state => {
          const items = state.items
            .map(i =>
              i.productId === productId
                ? { ...i, quantity: i.quantity - 1 }
                : i,
            )
            .filter(i => i.quantity > 0);
          return {
            items,
            ...(items.length === 0
              ? { storeId: null, storeName: null, selectedSlot: null }
              : {}),
          };
        }),

      removeItem: productId =>
        set(state => {
          const items = state.items.filter(i => i.productId !== productId);
          return {
            items,
            ...(items.length === 0
              ? { storeId: null, storeName: null, selectedSlot: null }
              : {}),
          };
        }),

      setSlot: slot => set({ selectedSlot: slot }),

      clearCart: () =>
        set({
          storeId: null,
          storeName: null,
          items: [],
          selectedSlot: null,
        }),

      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

      quantityOf: productId =>
        get().items.find(i => i.productId === productId)?.quantity ?? 0,

      subtotal: () =>
        get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),

      deliveryFee: () => {
        const sub = get().subtotal();
        if (sub === 0) return 0;
        return sub >= config.FREE_DELIVERY_THRESHOLD ? 0 : config.DELIVERY_FEE;
      },

      taxes: () => Math.round(get().subtotal() * config.TAX_RATE),

      total: () => {
        const s = get();
        return s.subtotal() + s.deliveryFee() + s.taxes();
      },
    }),
    {
      name: 'kiranago-cart',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        storeId: state.storeId,
        storeName: state.storeName,
        items: state.items,
        selectedSlot: state.selectedSlot,
      }),
    },
  ),
);

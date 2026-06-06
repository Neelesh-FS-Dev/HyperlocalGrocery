/**
 * Order store — caches the live order lists for the current role so multiple
 * screens can read the same real-time data without re-subscribing.
 */
import { create } from 'zustand';
import { Order, OrderStatus } from '../types';

interface OrderState {
  orders: Order[];
  activeOrderId: string | null;

  setOrders: (orders: Order[]) => void;
  upsertOrder: (order: Order) => void;
  setActiveOrderId: (id: string | null) => void;
  clear: () => void;

  // Selectors
  getById: (id: string) => Order | undefined;
  byStatus: (statuses: OrderStatus[]) => Order[];
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  activeOrderId: null,

  setOrders: orders => set({ orders }),

  upsertOrder: order =>
    set(state => {
      const idx = state.orders.findIndex(o => o.id === order.id);
      if (idx === -1) return { orders: [order, ...state.orders] };
      const next = [...state.orders];
      next[idx] = order;
      return { orders: next };
    }),

  setActiveOrderId: id => set({ activeOrderId: id }),

  clear: () => set({ orders: [], activeOrderId: null }),

  getById: id => get().orders.find(o => o.id === id),

  byStatus: statuses =>
    get().orders.filter(o => statuses.includes(o.status)),
}));

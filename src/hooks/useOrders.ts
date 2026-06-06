/**
 * Hook subscribing to the relevant order list for the current role and keeping
 * the order store in sync.
 */
import { useEffect, useState } from 'react';
import { Order, UserRole } from '../types';
import {
  subscribeCustomerOrders,
  subscribeStoreOrders,
  subscribeAgentOrders,
} from '../services/orderService';
import { useOrderStore } from '../store/orderStore';

interface UseOrdersParams {
  role: UserRole;
  customerId?: string;
  storeId?: string | null;
  agentId?: string;
}

export const useOrders = ({
  role,
  customerId,
  storeId,
  agentId,
}: UseOrdersParams) => {
  const setOrders = useOrderStore(s => s.setOrders);
  const orders = useOrderStore(s => s.orders);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const onChange = (list: Order[]) => {
      setOrders(list);
      setLoading(false);
    };
    const onError = (e: Error) => {
      setError(e.message);
      setLoading(false);
    };

    let unsubscribe: (() => void) | undefined;
    if (role === 'customer' && customerId) {
      unsubscribe = subscribeCustomerOrders(customerId, onChange, onError);
    } else if (role === 'owner' && storeId) {
      unsubscribe = subscribeStoreOrders(storeId, onChange, onError);
    } else if (role === 'agent' && agentId) {
      unsubscribe = subscribeAgentOrders(agentId, onChange, onError);
    } else {
      setLoading(false);
    }
    return () => unsubscribe?.();
  }, [role, customerId, storeId, agentId, setOrders]);

  return { orders, loading, error };
};

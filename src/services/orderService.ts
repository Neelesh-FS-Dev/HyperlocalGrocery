/**
 * Order service — order creation (with atomic slot booking), status
 * transitions, delivery-OTP verification and real-time subscriptions for the
 * customer, owner and agent views.
 */
import {
  firestore,
  Collections,
  serverTimestamp,
  FieldValue,
  FirebaseFirestoreTypes,
} from './firebase';
import {
  Order,
  OrderItem,
  OrderStatus,
  Address,
  DeliverySlotSelection,
  PaymentMethod,
} from '../types';
import { generateDeliveryOTP } from '../utils/generateOTP';
import { buildSlotId } from '../constants/slots';
import { config } from '../constants/config';

const ordersCol = () => firestore().collection(Collections.orders);

const mapOrder = (
  doc: FirebaseFirestoreTypes.DocumentSnapshot,
): Order => ({
  id: doc.id,
  ...(doc.data() as Omit<Order, 'id'>),
});

export interface CreateOrderInput {
  customerId: string;
  customerName: string;
  customerPhone: string;
  storeId: string;
  storeName: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  totalAmount: number;
  deliverySlot: DeliverySlotSelection;
  deliveryAddress: Address;
  paymentMethod: PaymentMethod;
  /** Set for online (Razorpay) orders so the server can reconcile the payment. */
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
}

/**
 * Atomically books a slot (incrementing `currentOrders`, rejecting full slots)
 * and creates the order document in a single transaction. Returns the new
 * order id and the generated delivery OTP.
 */
export const createOrder = async (
  input: CreateOrderInput,
): Promise<{ orderId: string; deliveryOTP: string }> => {
  const deliveryOTP = generateDeliveryOTP();
  const orderRef = ordersCol().doc();
  const slotId = buildSlotId(input.deliverySlot.date, input.deliverySlot.slot);
  const slotRef = firestore()
    .collection(Collections.stores)
    .doc(input.storeId)
    .collection(Collections.slots)
    .doc(slotId);

  await firestore().runTransaction(async tx => {
    const slotDoc = await tx.get(slotRef);
    if (slotDoc.exists) {
      const slot = slotDoc.data() as { currentOrders: number; maxOrders: number };
      if (slot.currentOrders >= slot.maxOrders) {
        throw new Error('Slot full');
      }
      tx.update(slotRef, { currentOrders: FieldValue.increment(1) });
    } else {
      // Slot doc not pre-created — create it with the first booking.
      tx.set(slotRef, {
        date: input.deliverySlot.date,
        slot: input.deliverySlot.slot,
        maxOrders: 20,
        currentOrders: 1,
        isEnabled: true,
      });
    }

    tx.set(orderRef, {
      customerId: input.customerId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      storeId: input.storeId,
      storeName: input.storeName,
      agentId: null,
      items: input.items,
      subtotal: input.subtotal,
      deliveryFee: input.deliveryFee,
      taxes: input.taxes,
      totalAmount: input.totalAmount,
      status: 'placed' as OrderStatus,
      deliverySlot: input.deliverySlot,
      deliveryAddress: input.deliveryAddress,
      deliveryOTP,
      paymentMethod: input.paymentMethod,
      // Always starts pending. Online orders are flipped to `paid` only by the
      // verifyRazorpayPayment Cloud Function; COD by the agent on delivery.
      paymentStatus: 'pending',
      ...(input.razorpayOrderId ? { razorpayOrderId: input.razorpayOrderId } : {}),
      ...(input.razorpayPaymentId
        ? { razorpayPaymentId: input.razorpayPaymentId }
        : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  return { orderId: orderRef.id, deliveryOTP };
};

export const getOrder = async (orderId: string): Promise<Order | null> => {
  const doc = await ordersCol().doc(orderId).get();
  return doc.exists ? mapOrder(doc) : null;
};

/** Live subscription to a single order (customer order tracking). */
export const subscribeOrder = (
  orderId: string,
  onChange: (order: Order | null) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  ordersCol()
    .doc(orderId)
    .onSnapshot(doc => onChange(doc.exists ? mapOrder(doc) : null), onError);

/** Live subscription to all of a customer's orders, newest first. */
export const subscribeCustomerOrders = (
  customerId: string,
  onChange: (orders: Order[]) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  ordersCol()
    .where('customerId', '==', customerId)
    .orderBy('createdAt', 'desc')
    .onSnapshot(snap => onChange(snap.docs.map(mapOrder)), onError);

/** Live subscription to a store's orders for the owner order screen. */
export const subscribeStoreOrders = (
  storeId: string,
  onChange: (orders: Order[]) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  ordersCol()
    .where('storeId', '==', storeId)
    .orderBy('createdAt', 'desc')
    .onSnapshot(snap => onChange(snap.docs.map(mapOrder)), onError);

/** Orders assigned to a delivery agent. */
export const subscribeAgentOrders = (
  agentId: string,
  onChange: (orders: Order[]) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  ordersCol()
    .where('agentId', '==', agentId)
    .orderBy('createdAt', 'desc')
    .onSnapshot(snap => onChange(snap.docs.map(mapOrder)), onError);

/** Generic status transition. */
export const updateOrderStatus = async (
  orderId: string,
  status: OrderStatus,
): Promise<void> => {
  await ordersCol()
    .doc(orderId)
    .update({ status, updatedAt: serverTimestamp() });
};

export const acceptOrder = (orderId: string) =>
  updateOrderStatus(orderId, 'accepted');

export const rejectOrder = (orderId: string) =>
  updateOrderStatus(orderId, 'cancelled');

export const cancelOrder = (orderId: string) =>
  updateOrderStatus(orderId, 'cancelled');

/**
 * Mark an order packed and assign an agent. In production the assignment is
 * done server-side by a Cloud Function; the optional `agentId` lets the client
 * pre-assign when known.
 */
export const packOrder = async (
  orderId: string,
  agentId?: string | null,
): Promise<void> => {
  await ordersCol()
    .doc(orderId)
    .update({
      status: 'packed',
      ...(agentId !== undefined ? { agentId } : {}),
      updatedAt: serverTimestamp(),
    });
};

export const assignAgent = async (
  orderId: string,
  agentId: string,
): Promise<void> => {
  await ordersCol()
    .doc(orderId)
    .update({ agentId, updatedAt: serverTimestamp() });
};

export const markOutForDelivery = (orderId: string) =>
  updateOrderStatus(orderId, 'out_for_delivery');

/** Updates payment status after a Razorpay charge. */
export const updatePaymentStatus = async (
  orderId: string,
  paymentStatus: Order['paymentStatus'],
  razorpayPaymentId?: string,
): Promise<void> => {
  await ordersCol()
    .doc(orderId)
    .update({
      paymentStatus,
      ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
      updatedAt: serverTimestamp(),
    });
};

/**
 * Verifies the delivery OTP and, on success, marks the order delivered and
 * credits the agent's earnings. Throws on an incorrect OTP.
 */
export const verifyDeliveryOtp = async (
  orderId: string,
  enteredOtp: string,
): Promise<void> => {
  const orderRef = ordersCol().doc(orderId);
  const doc = await orderRef.get();
  if (!doc.exists) throw new Error('Order not found');
  const order = doc.data() as Order;
  if (order.deliveryOTP !== enteredOtp.trim()) {
    throw new Error('Invalid OTP');
  }

  await orderRef.update({
    status: 'delivered',
    paymentStatus:
      order.paymentMethod === 'cod' ? 'paid' : order.paymentStatus,
    updatedAt: serverTimestamp(),
  });

  if (order.agentId) {
    await firestore()
      .collection(Collections.users)
      .doc(order.agentId)
      .update({
        totalEarnings: FieldValue.increment(config.AGENT_EARNING_PER_DELIVERY),
      });
  }
};

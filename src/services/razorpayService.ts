/**
 * Razorpay payment service.
 *
 * The secure flow has three steps, all anchored to a server-created order:
 *   1. createPaymentOrder() — a Cloud Function creates a Razorpay order. Payments
 *      made without an `order_id` cannot be captured and are auto-refunded.
 *   2. openCheckout()       — opens the native Checkout sheet for that order_id.
 *   3. verifyPayment()      — a Cloud Function verifies the signature server-side
 *      and flips the Firestore order to `paid`. The client never marks an order
 *      paid itself, so a forged success response cannot fake a payment.
 */
import RazorpayCheckout from 'react-native-razorpay';
import { functions } from './firebase';
import { config } from '../constants/config';

export interface RazorpayResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

/** A Razorpay order created on the server. `amount` is in paise. */
export interface PaymentOrder {
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface OpenCheckoutInput {
  order: PaymentOrder;
  contact: string;
  email?: string;
  name?: string;
  description?: string;
}

/**
 * Creates a Razorpay order via the `createRazorpayOrder` Cloud Function.
 * `amountRupees` is the order total in rupees; it is converted to paise here.
 */
export const createPaymentOrder = async (
  amountRupees: number,
  receipt?: string,
): Promise<PaymentOrder> => {
  const callable = functions().httpsCallable('createRazorpayOrder');
  const { data } = await callable({
    amount: Math.round(amountRupees * 100), // smallest currency subunit (paise)
    currency: 'INR',
    receipt,
  });
  return data as PaymentOrder;
};

/** Opens the native Checkout sheet for a server-created order. */
export const openCheckout = async (
  input: OpenCheckoutInput,
): Promise<RazorpayResult> => {
  const options = {
    description: input.description ?? 'Grocery Order',
    currency: input.order.currency,
    key: input.order.keyId || config.RAZORPAY_KEY_ID,
    // The order is authoritative for the charged amount; this is informational.
    amount: input.order.amount,
    order_id: input.order.razorpayOrderId,
    name: input.name ?? config.APP_NAME,
    prefill: {
      contact: input.contact,
      email: input.email ?? '',
    },
    theme: { color: '#2E7D32' },
  };
  return RazorpayCheckout.open(options) as Promise<RazorpayResult>;
};

/**
 * Verifies a completed payment via the `verifyRazorpayPayment` Cloud Function,
 * which marks the order paid on success. Rejects if verification fails.
 */
export const verifyPayment = async (input: {
  orderId: string;
  result: RazorpayResult;
}): Promise<void> => {
  const callable = functions().httpsCallable('verifyRazorpayPayment');
  const { data } = await callable({
    orderId: input.orderId,
    razorpayOrderId: input.result.razorpay_order_id,
    razorpayPaymentId: input.result.razorpay_payment_id,
    razorpaySignature: input.result.razorpay_signature,
  });
  if (!(data as { verified?: boolean })?.verified) {
    throw new Error('Payment verification failed');
  }
};

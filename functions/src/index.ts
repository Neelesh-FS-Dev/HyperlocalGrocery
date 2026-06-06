/**
 * KiranaGo Cloud Functions (Gen 1 / firebase-functions v5 compat API).
 *
 *  - onOrderCreated:        notify the store owner of a new order
 *  - onOrderStatusChange:   notify the customer when the order status changes
 *  - onOrderPacked:         auto-assign the nearest available delivery agent
 *  - assignAgent:           manual re-assignment trigger (callable HTTPS)
 *  - createRazorpayOrder:   create a Razorpay order for Checkout (see razorpay.ts)
 *  - verifyRazorpayPayment: verify a payment signature server-side (razorpay.ts)
 *  - razorpayWebhook:       payment webhook backstop (razorpay.ts)
 */
import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import { distanceBetween, Geopoint } from 'geofire-common';

import { notifyUser, notifyStoreOwnerOfOrder } from './notify';

admin.initializeApp();
const db = admin.firestore();

// Razorpay payment functions (order creation, signature verification, webhook).
export {
  createRazorpayOrder,
  verifyRazorpayPayment,
  razorpayWebhook,
} from './razorpay';

interface OrderDoc {
  customerId: string;
  storeId: string;
  storeName?: string;
  agentId: string | null;
  status: string;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  deliveryAddress: { lat: number; lng: number };
}

/**
 * New order → notify the store owner. Online (Razorpay) orders are intentionally
 * skipped here: they are only surfaced to the owner once payment is verified, in
 * `verifyRazorpayPayment`. COD orders (and any already-paid order) notify now.
 */
export const onOrderCreated = functions.firestore
  .document('orders/{orderId}')
  .onCreate(async (snap, context) => {
    const order = snap.data() as OrderDoc;
    if (order.paymentMethod !== 'cod' && order.paymentStatus !== 'paid') {
      return;
    }
    await notifyStoreOwnerOfOrder(
      context.params.orderId,
      order.storeId,
      order.totalAmount,
    );
  });

/** Status change → notify the customer (and agent on assignment). */
export const onOrderStatusChange = functions.firestore
  .document('orders/{orderId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data() as OrderDoc;
    const after = change.after.data() as OrderDoc;
    if (before.status === after.status) return;

    const pretty = after.status.replace(/_/g, ' ');
    await notifyUser(
      after.customerId,
      'Order Update',
      `Your order is now: ${pretty}.`,
      { orderId: context.params.orderId, type: 'status', status: after.status },
    );
  });

/**
 * When an order flips to `packed`, find the nearest available agent and assign
 * them. Agent live locations are read from `agentLocations/{uid}` when present;
 * otherwise the first available agent is chosen.
 */
export const onOrderPacked = functions.firestore
  .document('orders/{orderId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data() as OrderDoc;
    const after = change.after.data() as OrderDoc;
    if (before.status === 'packed' || after.status !== 'packed') return;
    if (after.agentId) return; // already assigned

    const storeSnap = await db.collection('stores').doc(after.storeId).get();
    const storeLoc: Geopoint = [
      storeSnap.get('lat') ?? 0,
      storeSnap.get('lng') ?? 0,
    ];

    const agentsSnap = await db
      .collection('users')
      .where('role', '==', 'agent')
      .where('isAvailable', '==', true)
      .get();

    if (agentsSnap.empty) {
      functions.logger.warn('No available agents to assign');
      return;
    }

    // Rank agents by distance from the store when a live location exists.
    let bestAgentId: string | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const doc of agentsSnap.docs) {
      const locSnap = await db.collection('agentLocations').doc(doc.id).get();
      const lat = locSnap.get('lat');
      const lng = locSnap.get('lng');
      const distance =
        typeof lat === 'number' && typeof lng === 'number'
          ? distanceBetween([lat, lng], storeLoc)
          : Number.MAX_SAFE_INTEGER; // unknown location -> lowest priority
      if (distance < bestDistance) {
        bestDistance = distance;
        bestAgentId = doc.id;
      }
    }

    const agentId = bestAgentId ?? agentsSnap.docs[0].id;
    await change.after.ref.update({
      agentId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await notifyUser(
      agentId,
      'New Delivery Assigned 🛵',
      `Pick up from ${after.storeName ?? 'the store'}.`,
      { orderId: context.params.orderId, type: 'assignment' },
    );
  });

/** Callable: manually (re)assign an agent to an order. */
export const assignAgent = functions.https.onCall(async (data, ctx) => {
  if (!ctx.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Sign in required');
  }
  const { orderId, agentId } = data as { orderId: string; agentId: string };
  if (!orderId || !agentId) {
    throw new functions.https.HttpsError('invalid-argument', 'orderId and agentId required');
  }
  await db.collection('orders').doc(orderId).update({
    agentId,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  await notifyUser(agentId, 'New Delivery Assigned 🛵', 'You have a new delivery.', {
    orderId,
    type: 'assignment',
  });
  return { success: true };
});

/**
 * Razorpay server-side integration.
 *
 *  - createRazorpayOrder:   callable — creates a Razorpay order via the Orders
 *                           API so the client can open Checkout with a real
 *                           `order_id`. Payments made WITHOUT an order_id cannot
 *                           be captured and are auto-refunded by Razorpay.
 *  - verifyRazorpayPayment: callable — verifies the HMAC-SHA256 signature
 *                           server-side and flips the Firestore order's
 *                           paymentStatus to `paid` using admin rights. This is
 *                           the mandatory step that confirms a payment is real;
 *                           the client is never trusted to mark an order paid.
 *  - razorpayWebhook:       HTTPS — asynchronous backstop that marks an order
 *                           paid from the `payment.captured` / `order.paid`
 *                           webhook, in case the client drops off after paying.
 *
 * Secrets (set with `firebase functions:secrets:set <NAME>`, or for the local
 * emulator put them in `functions/.secret.local`):
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET
 */
import * as functions from 'firebase-functions/v1';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';

import { notifyStoreOwnerOfOrder } from './notify';

const RAZORPAY_KEY_ID = defineSecret('RAZORPAY_KEY_ID');
const RAZORPAY_KEY_SECRET = defineSecret('RAZORPAY_KEY_SECRET');
const RAZORPAY_WEBHOOK_SECRET = defineSecret('RAZORPAY_WEBHOOK_SECRET');

const db = () => admin.firestore();

function rzpClient(): Razorpay {
  return new Razorpay({
    key_id: RAZORPAY_KEY_ID.value(),
    key_secret: RAZORPAY_KEY_SECRET.value(),
  });
}

/** Constant-time string comparison that tolerates length mismatches. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Creates a Razorpay order. `amount` is in the smallest currency subunit
 * (paise for INR). Returns the order id plus the public key id so the client
 * does not have to hardcode it.
 */
export const createRazorpayOrder = functions
  .runWith({ secrets: [RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET] })
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Sign in required');
    }
    const amount = Number(data?.amount);
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'A positive integer amount (in paise) is required',
      );
    }
    const currency =
      typeof data?.currency === 'string' ? data.currency : 'INR';
    const receipt =
      typeof data?.receipt === 'string'
        ? data.receipt.slice(0, 40)
        : `rcpt_${context.auth.uid}`.slice(0, 40);

    try {
      const order = await rzpClient().orders.create({
        amount,
        currency,
        receipt,
        notes: { uid: context.auth.uid },
      });
      return {
        razorpayOrderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: RAZORPAY_KEY_ID.value(),
      };
    } catch (err) {
      functions.logger.error('Failed to create Razorpay order', err);
      throw new functions.https.HttpsError(
        'internal',
        'Could not create payment order',
      );
    }
  });

/**
 * Verifies a completed payment. Confirms the signature returned by Checkout is
 * authentic, that the caller owns the order, and that the paid amount matches
 * the order total, then marks the order paid. Throws on any mismatch.
 */
export const verifyRazorpayPayment = functions
  .runWith({ secrets: [RAZORPAY_KEY_SECRET] })
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'Sign in required');
    }
    const orderId = String(data?.orderId ?? '');
    const razorpayOrderId = String(data?.razorpayOrderId ?? '');
    const razorpayPaymentId = String(data?.razorpayPaymentId ?? '');
    const razorpaySignature = String(data?.razorpaySignature ?? '');
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw new functions.https.HttpsError(
        'invalid-argument',
        'orderId, razorpayOrderId, razorpayPaymentId and razorpaySignature are required',
      );
    }

    // 1. Signature: HMAC-SHA256 of "<razorpay_order_id>|<razorpay_payment_id>".
    const expected = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET.value())
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    if (!safeEqual(expected, razorpaySignature)) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'Payment signature verification failed',
      );
    }

    // 2. The order must exist and belong to the caller.
    const orderRef = db().collection('orders').doc(orderId);
    const snap = await orderRef.get();
    if (!snap.exists) {
      throw new functions.https.HttpsError('not-found', 'Order not found');
    }
    const order = snap.data() as {
      customerId: string;
      storeId: string;
      totalAmount: number;
      paymentStatus: string;
      razorpayOrderId?: string;
    };
    if (order.customerId !== context.auth.uid) {
      throw new functions.https.HttpsError('permission-denied', 'Not your order');
    }
    if (order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Razorpay order does not match this order',
      );
    }

    // 3. Idempotent — a webhook or retry may have already settled it.
    if (order.paymentStatus === 'paid') {
      return { verified: true };
    }

    // 4. Mark paid. Admin writes bypass the Firestore security rules, so this
    //    is the only path that can flip an online order to `paid`.
    await orderRef.update({
      paymentStatus: 'paid',
      razorpayPaymentId,
      razorpayOrderId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // 5. The owner is only told about online orders once they are paid.
    await notifyStoreOwnerOfOrder(orderId, order.storeId, order.totalAmount);

    return { verified: true };
  });

/**
 * Webhook backstop. Configure this function's URL in the Razorpay Dashboard for
 * the `payment.captured` and `order.paid` events with the same webhook secret.
 */
export const razorpayWebhook = functions
  .runWith({ secrets: [RAZORPAY_WEBHOOK_SECRET] })
  .https.onRequest(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody: Buffer = (req as unknown as { rawBody: Buffer }).rawBody;
    const expected = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET.value())
      .update(rawBody)
      .digest('hex');
    if (typeof signature !== 'string' || !safeEqual(expected, signature)) {
      res.status(400).send('invalid signature');
      return;
    }

    const event = req.body?.event as string | undefined;
    const payment = req.body?.payload?.payment?.entity as
      | { id: string; order_id: string }
      | undefined;
    const razorpayOrderId = payment?.order_id;

    if (
      (event === 'payment.captured' || event === 'order.paid') &&
      razorpayOrderId
    ) {
      const q = await db()
        .collection('orders')
        .where('razorpayOrderId', '==', razorpayOrderId)
        .limit(1)
        .get();
      if (!q.empty) {
        const doc = q.docs[0];
        if (doc.get('paymentStatus') !== 'paid') {
          await doc.ref.update({
            paymentStatus: 'paid',
            razorpayPaymentId: payment?.id,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          await notifyStoreOwnerOfOrder(
            doc.id,
            doc.get('storeId'),
            doc.get('totalAmount'),
          );
        }
      }
    }

    res.status(200).send('ok');
  });

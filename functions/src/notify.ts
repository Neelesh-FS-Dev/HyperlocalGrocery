/**
 * Shared FCM notification helper used by the order triggers and the Razorpay
 * payment functions.
 */
import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';

/** Sends an FCM notification to a user by uid, if they have a token. */
export async function notifyUser(
  uid: string,
  title: string,
  body: string,
  data: Record<string, string> = {},
): Promise<void> {
  const db = admin.firestore();
  const userSnap = await db.collection('users').doc(uid).get();
  const token = userSnap.get('fcmToken');
  if (!token) {
    functions.logger.info(`No FCM token for user ${uid}`);
    return;
  }
  try {
    await admin.messaging().send({
      token,
      notification: { title, body },
      data,
      android: { priority: 'high', notification: { channelId: 'orders' } },
      apns: { payload: { aps: { sound: 'default' } } },
    });
  } catch (err) {
    functions.logger.error(`Failed to notify ${uid}`, err);
  }
}

/** Notifies a store's owner that a new (paid or COD) order has come in. */
export async function notifyStoreOwnerOfOrder(
  orderId: string,
  storeId: string,
  totalAmount: number,
): Promise<void> {
  const db = admin.firestore();
  const storeSnap = await db.collection('stores').doc(storeId).get();
  const ownerId = storeSnap.get('ownerId');
  if (!ownerId) return;
  await notifyUser(
    ownerId,
    'New Order Received 🛒',
    `You have a new order worth ₹${totalAmount}.`,
    { orderId, type: 'new_order' },
  );
}

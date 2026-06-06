/**
 * Push notification service — FCM token management + local display via notifee.
 */
import { Platform } from 'react-native';
import notifee, {
  AndroidImportance,
  EventType,
} from '@notifee/react-native';
import { messaging } from './firebase';
import { FirebaseMessagingTypes } from '@react-native-firebase/messaging';

const DEFAULT_CHANNEL_ID = 'orders';

/** Requests notification permission (iOS + Android 13+). */
export const requestNotificationPermission = async (): Promise<boolean> => {
  const settings = await notifee.requestPermission();
  const authStatus = await messaging().requestPermission();
  const enabled =
    authStatus === FirebaseMessagingTypes.AuthorizationStatus.AUTHORIZED ||
    authStatus === FirebaseMessagingTypes.AuthorizationStatus.PROVISIONAL;
  return enabled || settings.authorizationStatus >= 1;
};

/** Returns the device's FCM token (registering for remote messages first). */
export const getFcmToken = async (): Promise<string> => {
  if (Platform.OS === 'ios') {
    await messaging().registerDeviceForRemoteMessages();
  }
  return messaging().getToken();
};

/** Subscribe to FCM token refreshes. */
export const onTokenRefresh = (cb: (token: string) => void): (() => void) =>
  messaging().onTokenRefresh(cb);

/** Creates the Android notification channel used for order updates. */
export const createNotificationChannel = async (): Promise<void> => {
  await notifee.createChannel({
    id: DEFAULT_CHANNEL_ID,
    name: 'Order Updates',
    importance: AndroidImportance.HIGH,
  });
};

/** Displays a local notification (used for foreground FCM messages). */
export const displayNotification = async (
  title: string,
  body: string,
): Promise<void> => {
  await notifee.displayNotification({
    title,
    body,
    android: {
      channelId: DEFAULT_CHANNEL_ID,
      smallIcon: 'ic_launcher',
      importance: AndroidImportance.HIGH,
      pressAction: { id: 'default' },
    },
  });
};

/**
 * Wires up foreground + background message handlers. Call once at app start.
 * Returns an unsubscribe for the foreground listener.
 */
export const registerMessageHandlers = (): (() => void) => {
  const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
    const { title, body } = remoteMessage.notification ?? {};
    if (title || body) {
      await displayNotification(title ?? 'KiranaGo', body ?? '');
    }
  });

  // Background/quit FCM messages are handled by setBackgroundMessageHandler,
  // which must be registered at module scope in index.js.
  notifee.onForegroundEvent(({ type }) => {
    if (type === EventType.PRESS) {
      // Hook navigation here if deep-linking from a notification.
    }
  });

  return unsubscribeForeground;
};

/** Background handler — register from index.js outside the React tree. */
export const backgroundMessageHandler = async (
  _remoteMessage: FirebaseMessagingTypes.RemoteMessage,
): Promise<void> => {
  // Data-only messages can be processed here. Notification messages are shown
  // automatically by the OS when the app is backgrounded.
};

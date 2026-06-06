/**
 * Central Firebase access point. All other services import the SDK handles from
 * here so we never sprinkle `@react-native-firebase/*` imports across the app.
 *
 * @react-native-firebase auto-initialises from the native config files
 * (google-services.json / GoogleService-Info.plist), so there is no manual
 * `initializeApp` call needed here.
 */
import firebaseAuth, {
  FirebaseAuthTypes,
} from '@react-native-firebase/auth';
import firebaseFirestore, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import firebaseStorage from '@react-native-firebase/storage';
import firebaseMessaging from '@react-native-firebase/messaging';
import firebaseFunctions from '@react-native-firebase/functions';

export const auth = firebaseAuth;
export const firestore = firebaseFirestore;
export const storage = firebaseStorage;
export const messaging = firebaseMessaging;
export const functions = firebaseFunctions;

/** Convenience handle for `firestore.FieldValue`. */
export const FieldValue = firebaseFirestore.FieldValue;

/** Server timestamp sentinel. */
export const serverTimestamp = () => firebaseFirestore.FieldValue.serverTimestamp();

// Collection name constants — single source of truth for collection paths.
export const Collections = {
  users: 'users',
  stores: 'stores',
  products: 'products', // subcollection of stores
  slots: 'slots', // subcollection of stores
  orders: 'orders',
} as const;

export type {
  FirebaseAuthTypes,
  FirebaseFirestoreTypes,
};

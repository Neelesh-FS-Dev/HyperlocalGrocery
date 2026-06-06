/**
 * Authentication + user-document service. Handles Firebase phone auth and the
 * `users/{uid}` Firestore document lifecycle.
 */
import {
  auth,
  firestore,
  Collections,
  serverTimestamp,
  FirebaseAuthTypes,
} from './firebase';
import { AppUser, UserRole, Address, VehicleType } from '../types';
import { toE164 } from '../utils/validatePhone';

export type PhoneConfirmation =
  FirebaseAuthTypes.ConfirmationResult;

/**
 * The confirmation result is not serialisable, so it cannot be passed through
 * navigation params. We keep it in this module-level holder between the
 * PhoneLogin and OTPVerify screens.
 */
let pendingConfirmation: PhoneConfirmation | null = null;
export const setPendingConfirmation = (c: PhoneConfirmation | null) => {
  pendingConfirmation = c;
};
export const getPendingConfirmation = (): PhoneConfirmation | null =>
  pendingConfirmation;

/** Starts phone-number sign-in and stashes the confirmation handle. */
export const signInWithPhone = async (
  phone: string,
): Promise<PhoneConfirmation> => {
  const confirmation = await auth().signInWithPhoneNumber(toE164(phone));
  pendingConfirmation = confirmation;
  return confirmation;
};

/** Confirms the SMS OTP code and returns the signed-in firebase user. */
export const confirmOtp = async (
  confirmation: PhoneConfirmation,
  code: string,
): Promise<FirebaseAuthTypes.User> => {
  const credential = await confirmation.confirm(code);
  if (!credential?.user) throw new Error('OTP confirmation failed');
  return credential.user;
};

/** Current firebase auth user (or null). */
export const getCurrentAuthUser = (): FirebaseAuthTypes.User | null =>
  auth().currentUser;

/** Reads the `users/{uid}` document, or null if the user hasn't onboarded. */
export const getUserProfile = async (
  uid: string,
): Promise<AppUser | null> => {
  const doc = await firestore().collection(Collections.users).doc(uid).get();
  if (!doc.exists) return null;
  return { uid: doc.id, ...(doc.data() as Omit<AppUser, 'uid'>) };
};

export interface CreateProfileInput {
  name: string;
  role: UserRole;
  vehicleType?: VehicleType;
  fcmToken?: string;
}

/** Creates the `users/{uid}` document after role selection / profile setup. */
export const createUserProfile = async (
  input: CreateProfileInput,
): Promise<AppUser> => {
  const current = getCurrentAuthUser();
  if (!current) throw new Error('Not authenticated');

  const profile: Omit<AppUser, 'createdAt'> = {
    uid: current.uid,
    name: input.name.trim(),
    phone: current.phoneNumber ?? '',
    role: input.role,
    fcmToken: input.fcmToken ?? '',
    addresses: [],
    ...(input.role === 'agent'
      ? {
          vehicleType: input.vehicleType ?? 'bike',
          isAvailable: false,
          totalEarnings: 0,
        }
      : {}),
  };

  await firestore()
    .collection(Collections.users)
    .doc(current.uid)
    .set({ ...profile, createdAt: serverTimestamp() });

  return profile as AppUser;
};

/** Partial update of the user document. */
export const updateUserProfile = async (
  uid: string,
  data: Partial<AppUser>,
): Promise<void> => {
  await firestore().collection(Collections.users).doc(uid).update(data);
};

/** Persists/refreshes the user's FCM token. */
export const saveFcmToken = async (
  uid: string,
  token: string,
): Promise<void> => {
  await firestore()
    .collection(Collections.users)
    .doc(uid)
    .update({ fcmToken: token });
};

/** Replaces the user's address list (used by the Address screen). */
export const saveAddresses = async (
  uid: string,
  addresses: Address[],
): Promise<void> => {
  await firestore()
    .collection(Collections.users)
    .doc(uid)
    .update({ addresses });
};

/** Toggle agent availability (online/offline). */
export const setAgentAvailability = async (
  uid: string,
  isAvailable: boolean,
): Promise<void> => {
  await firestore()
    .collection(Collections.users)
    .doc(uid)
    .update({ isAvailable });
};

export const signOut = async (): Promise<void> => {
  await auth().signOut();
};

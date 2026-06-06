/**
 * Store service — geohash-based nearby queries, store CRUD and the open/close
 * toggle.
 */
import {
  firestore,
  Collections,
  serverTimestamp,
  FirebaseFirestoreTypes,
} from './firebase';
import { Store, Slot, SlotName } from '../types';
import { encodeGeohash, getQueryBounds, distanceKm } from '../utils/geohash';
import { SLOT_DEFINITIONS, buildSlotId, getSlotDefinition } from '../constants/slots';

const mapStore = (
  doc: FirebaseFirestoreTypes.DocumentSnapshot,
): Store => ({
  id: doc.id,
  ...(doc.data() as Omit<Store, 'id'>),
});

/**
 * Nearby open stores within `radiusKm`, sorted by distance. Implements the
 * geofire bounds query then filters by exact distance client-side.
 */
export const getNearbyStores = async (
  lat: number,
  lng: number,
  radiusKm: number,
): Promise<Store[]> => {
  const bounds = getQueryBounds(lat, lng, radiusKm);
  const snapshots = await Promise.all(
    bounds.map(b =>
      firestore()
        .collection(Collections.stores)
        .where('isOpen', '==', true)
        .orderBy('geohash')
        .startAt(b[0])
        .endAt(b[1])
        .get(),
    ),
  );

  const matched: Store[] = [];
  const seen = new Set<string>();
  for (const snap of snapshots) {
    for (const doc of snap.docs) {
      if (seen.has(doc.id)) continue;
      const data = doc.data() as Store;
      const d = distanceKm([data.lat, data.lng], [lat, lng]);
      if (d <= radiusKm) {
        seen.add(doc.id);
        matched.push({ ...mapStore(doc), distanceKm: d });
      }
    }
  }
  return matched.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
};

/** Live subscription to a single store document. */
export const subscribeStore = (
  storeId: string,
  onChange: (store: Store | null) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  firestore()
    .collection(Collections.stores)
    .doc(storeId)
    .onSnapshot(
      doc => onChange(doc.exists ? mapStore(doc) : null),
      onError,
    );

export const getStore = async (storeId: string): Promise<Store | null> => {
  const doc = await firestore()
    .collection(Collections.stores)
    .doc(storeId)
    .get();
  return doc.exists ? mapStore(doc) : null;
};

/** Returns the store owned by `ownerId`, if any. */
export const getStoreByOwner = async (
  ownerId: string,
): Promise<Store | null> => {
  const snap = await firestore()
    .collection(Collections.stores)
    .where('ownerId', '==', ownerId)
    .limit(1)
    .get();
  return snap.empty ? null : mapStore(snap.docs[0]);
};

export interface CreateStoreInput {
  ownerId: string;
  name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  deliveryRadius?: number;
  categories?: string[];
}

/** Creates a store document with a derived geohash. Returns the new id. */
export const createStore = async (
  input: CreateStoreInput,
): Promise<string> => {
  const ref = firestore().collection(Collections.stores).doc();
  const store = {
    ownerId: input.ownerId,
    name: input.name.trim(),
    phone: input.phone,
    address: input.address.trim(),
    lat: input.lat,
    lng: input.lng,
    geohash: encodeGeohash(input.lat, input.lng),
    isOpen: false,
    rating: 0,
    totalRatings: 0,
    deliveryRadius: input.deliveryRadius ?? 5,
    categories: input.categories ?? [],
    createdAt: serverTimestamp(),
  };
  await ref.set(store);
  return ref.id;
};

/** Toggles store open/close — drives the customer real-time availability. */
export const setStoreOpen = async (
  storeId: string,
  isOpen: boolean,
): Promise<void> => {
  await firestore()
    .collection(Collections.stores)
    .doc(storeId)
    .update({ isOpen });
};

// ---------------------------------------------------------------------------
// Delivery slots (stores/{storeId}/slots subcollection)
// ---------------------------------------------------------------------------

const slotsRef = (storeId: string) =>
  firestore()
    .collection(Collections.stores)
    .doc(storeId)
    .collection(Collections.slots);

const mapSlot = (doc: FirebaseFirestoreTypes.DocumentSnapshot): Slot => ({
  id: doc.id,
  ...(doc.data() as Omit<Slot, 'id'>),
});

/** Fetch all slot documents for a given date. */
export const getSlotsForDate = async (
  storeId: string,
  date: string,
): Promise<Slot[]> => {
  const snap = await slotsRef(storeId).where('date', '==', date).get();
  return snap.docs.map(mapSlot);
};

/** Live subscription to a store's slots for a date (cart slot picker). */
export const subscribeSlotsForDate = (
  storeId: string,
  date: string,
  onChange: (slots: Slot[]) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  slotsRef(storeId)
    .where('date', '==', date)
    .onSnapshot(snap => onChange(snap.docs.map(mapSlot)), onError);

/**
 * Upserts a slot definition for a date with the owner's chosen `maxOrders` and
 * enabled flag, preserving any existing `currentOrders` count.
 */
export const upsertSlot = async (
  storeId: string,
  date: string,
  slot: SlotName,
  maxOrders: number,
  isEnabled: boolean,
): Promise<void> => {
  const def = getSlotDefinition(slot);
  const id = buildSlotId(date, slot);
  await slotsRef(storeId)
    .doc(id)
    .set(
      {
        date,
        slot,
        startTime: def.startTime,
        endTime: def.endTime,
        maxOrders,
        isEnabled,
      },
      { merge: true },
    );
  // Ensure currentOrders exists without clobbering an existing value.
  const doc = await slotsRef(storeId).doc(id).get();
  if (doc.data()?.currentOrders === undefined) {
    await slotsRef(storeId).doc(id).set({ currentOrders: 0 }, { merge: true });
  }
};

/** Applies the full set of slot definitions to a date in one go. */
export const applySlotSettings = async (
  storeId: string,
  date: string,
  settings: Record<SlotName, { maxOrders: number; isEnabled: boolean }>,
): Promise<void> => {
  await Promise.all(
    SLOT_DEFINITIONS.map(def =>
      upsertSlot(
        storeId,
        date,
        def.slot,
        settings[def.slot].maxOrders,
        settings[def.slot].isEnabled,
      ),
    ),
  );
};

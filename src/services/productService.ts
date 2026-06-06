/**
 * Product service — CRUD + real-time subscriptions on the
 * `stores/{storeId}/products` subcollection.
 */
import {
  firestore,
  Collections,
  serverTimestamp,
  FieldValue,
  FirebaseFirestoreTypes,
} from './firebase';
import { Product } from '../types';

const productsRef = (storeId: string) =>
  firestore()
    .collection(Collections.stores)
    .doc(storeId)
    .collection(Collections.products);

const mapProduct = (
  storeId: string,
  doc: FirebaseFirestoreTypes.DocumentSnapshot,
): Product => ({
  id: doc.id,
  storeId,
  ...(doc.data() as Omit<Product, 'id' | 'storeId'>),
});

/** Live subscription to all products of a store (customer + owner views). */
export const subscribeProducts = (
  storeId: string,
  onChange: (products: Product[]) => void,
  onError?: (e: Error) => void,
): (() => void) =>
  productsRef(storeId)
    .orderBy('name')
    .onSnapshot(
      snap => onChange(snap.docs.map(d => mapProduct(storeId, d))),
      onError,
    );

export const getProducts = async (storeId: string): Promise<Product[]> => {
  const snap = await productsRef(storeId).orderBy('name').get();
  return snap.docs.map(d => mapProduct(storeId, d));
};

// High code point that sorts after any realistic name suffix — used to bound a
// Firestore prefix range query: startAt(q) .. endAt(q + PREFIX_END).
const PREFIX_END = String.fromCharCode(0xf8ff);

/**
 * Prefix search across a single store, or all stores (collectionGroup) when no
 * storeId is given. Firestore only supports prefix matches, so this matches the
 * start of the product name (case-sensitive). Requires a `products`
 * collection-group index on `name`.
 */
export const searchProducts = async (
  term: string,
  storeId?: string,
): Promise<Product[]> => {
  const q = term.trim();
  if (!q) return [];

  if (storeId) {
    const snap = await productsRef(storeId)
      .orderBy('name')
      .startAt(q)
      .endAt(q + PREFIX_END)
      .limit(40)
      .get();
    return snap.docs.map(d => mapProduct(storeId, d));
  }

  const snap = await firestore()
    .collectionGroup(Collections.products)
    .orderBy('name')
    .startAt(q)
    .endAt(q + PREFIX_END)
    .limit(40)
    .get();
  return snap.docs.map(d => ({
    id: d.id,
    storeId: d.ref.parent.parent?.id,
    ...(d.data() as Omit<Product, 'id' | 'storeId'>),
  }));
};

export interface AddProductInput {
  name: string;
  category: string;
  price: number;
  mrp: number;
  unit: string;
  stock: number;
  imageUrl: string;
}

/** Adds a product to a store. Returns the new product id. */
export const addProduct = async (
  storeId: string,
  input: AddProductInput,
): Promise<string> => {
  const ref = productsRef(storeId).doc();
  await ref.set({
    ...input,
    name: input.name.trim(),
    isAvailable: input.stock > 0,
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateProduct = async (
  storeId: string,
  productId: string,
  data: Partial<Product>,
): Promise<void> => {
  await productsRef(storeId)
    .doc(productId)
    .update({ ...data, updatedAt: serverTimestamp() });
};

/** Inline stock edit from the inventory screen. */
export const updateStock = async (
  storeId: string,
  productId: string,
  stock: number,
): Promise<void> => {
  await productsRef(storeId).doc(productId).update({
    stock,
    isAvailable: stock > 0,
    updatedAt: serverTimestamp(),
  });
};

/** Decrement stock atomically after an order is placed. */
export const decrementStock = async (
  storeId: string,
  productId: string,
  quantity: number,
): Promise<void> => {
  await productsRef(storeId)
    .doc(productId)
    .update({
      stock: FieldValue.increment(-quantity),
      updatedAt: serverTimestamp(),
    });
};

export const setAvailability = async (
  storeId: string,
  productId: string,
  isAvailable: boolean,
): Promise<void> => {
  await productsRef(storeId).doc(productId).update({ isAvailable });
};

export const deleteProduct = async (
  storeId: string,
  productId: string,
): Promise<void> => {
  await productsRef(storeId).doc(productId).delete();
};

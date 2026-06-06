/**
 * Firebase Storage service — image upload for product photos.
 */
import { storage } from './firebase';

/**
 * Uploads a local file URI to Firebase Storage and returns the public download
 * URL. `path` is the destination path inside the bucket.
 */
export const uploadImage = async (
  localUri: string,
  path: string,
): Promise<string> => {
  const ref = storage().ref(path);
  await ref.putFile(localUri);
  return ref.getDownloadURL();
};

/** Convenience helper for product images. */
export const uploadProductImage = async (
  storeId: string,
  localUri: string,
): Promise<string> => {
  const filename = localUri.split('/').pop() ?? `product_${Date.now()}.jpg`;
  return uploadImage(localUri, `stores/${storeId}/products/${filename}`);
};

export const deleteImage = async (path: string): Promise<void> => {
  await storage().ref(path).delete();
};

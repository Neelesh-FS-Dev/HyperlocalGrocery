/**
 * Shared application types.
 *
 * Firestore timestamps are represented here as `FirestoreTimestamp` which is a
 * minimal structural type so the app code does not need to import the firestore
 * SDK just to reference the shape of a timestamp.
 */

export type UserRole = 'customer' | 'owner' | 'agent';

export type OrderStatus =
  | 'placed'
  | 'accepted'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type SlotName = 'morning' | 'afternoon' | 'evening';

export type PaymentMethod = 'razorpay' | 'cod';

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export type VehicleType = 'bike' | 'scooter' | 'bicycle' | 'car';

/**
 * Structural shape of a Firestore Timestamp. The real SDK object has more
 * methods, but `seconds`/`toMillis` is all the UI ever needs.
 */
export interface FirestoreTimestamp {
  seconds: number;
  nanoseconds: number;
  toMillis: () => number;
  toDate: () => Date;
}

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface Address {
  id: string;
  label: string; // Home / Work / Other
  line1: string;
  line2?: string;
  city: string;
  pincode: string;
  lat: number;
  lng: number;
  isDefault?: boolean;
}

export interface AppUser {
  uid: string;
  name: string;
  phone: string;
  role: UserRole;
  fcmToken?: string;
  addresses: Address[];
  // Agent-only fields
  vehicleType?: VehicleType;
  isAvailable?: boolean;
  totalEarnings?: number;
  createdAt?: FirestoreTimestamp;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  geohash: string;
  isOpen: boolean;
  rating: number;
  totalRatings: number;
  deliveryRadius: number; // in km
  categories: string[];
  /** Computed client-side from the user's location; not stored in Firestore. */
  distanceKm?: number;
  createdAt?: FirestoreTimestamp;
}

export interface Product {
  id: string;
  storeId?: string;
  name: string;
  category: string;
  price: number;
  mrp: number;
  unit: string; // e.g. "1 kg", "500 g", "1 L"
  stock: number;
  imageUrl: string;
  isAvailable: boolean;
  updatedAt?: FirestoreTimestamp;
}

export interface Slot {
  id: string;
  date: string; // YYYY-MM-DD
  slot: SlotName;
  startTime: string; // "07:00"
  endTime: string; // "11:00"
  maxOrders: number;
  currentOrders: number;
  isEnabled?: boolean;
}

export interface DeliverySlotSelection {
  date: string;
  slot: SlotName;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  imageUrl: string;
  quantity: number;
  stock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  quantity: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  storeId: string;
  storeName?: string;
  agentId: string | null;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  taxes: number;
  totalAmount: number;
  status: OrderStatus;
  deliverySlot: DeliverySlotSelection;
  deliveryAddress: Address;
  deliveryOTP: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt?: FirestoreTimestamp;
  updatedAt?: FirestoreTimestamp;
}

export interface Category {
  id: string;
  name: string;
  icon: string; // MaterialCommunityIcons name
}

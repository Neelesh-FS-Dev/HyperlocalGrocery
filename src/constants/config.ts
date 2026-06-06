/**
 * App-wide configuration. In a production app the secret-bearing values
 * (Razorpay key, Cloud Functions base URL, Maps key) should be injected via
 * native build config / .env rather than committed. They are centralised here
 * so there is a single place to wire them up.
 */
export const config = {
  // Razorpay public key id. Primarily returned by the createRazorpayOrder Cloud
  // Function; this value is only a fallback for Checkout. The key *secret* lives
  // exclusively in Secret Manager on the server, never here.
  RAZORPAY_KEY_ID: 'rzp_test_SyGOw5RFIrDkuS',

  // Base URL for HTTPS Cloud Functions (e.g. the Razorpay webhook). Callable
  // functions are invoked via @react-native-firebase/functions, which resolves
  // the project from the native config automatically.
  CLOUD_FUNCTIONS_BASE_URL:
    'https://us-central1-hyperlocalgrocery-cb29b.cloudfunctions.net',

  // Google Maps API key (also configured natively in AndroidManifest/AppDelegate).
  GOOGLE_MAPS_API_KEY: 'YOUR_GOOGLE_MAPS_API_KEY',

  APP_NAME: 'KiranaGo',

  // Delivery economics
  DELIVERY_FEE: 20,
  FREE_DELIVERY_THRESHOLD: 500,
  TAX_RATE: 0.05, // 5% GST applied on subtotal

  // Nearby store search radius (km)
  DEFAULT_SEARCH_RADIUS_KM: 5,

  // Stock alert threshold for owners
  LOW_STOCK_THRESHOLD: 5,

  // OTP resend countdown (seconds)
  OTP_RESEND_SECONDS: 30,

  // Agent earning per delivery
  AGENT_EARNING_PER_DELIVERY: 30,

  // Default map region delta
  MAP_LATITUDE_DELTA: 0.0922,
  MAP_LONGITUDE_DELTA: 0.0421,

  // AsyncStorage keys
  STORAGE_KEYS: {
    SESSION: '@kiranago/session',
    LANGUAGE: '@kiranago/language',
    LOCATION: '@kiranago/location',
  },
} as const;

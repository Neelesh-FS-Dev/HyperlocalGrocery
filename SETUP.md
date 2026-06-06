# KiranaGo — Setup Guide

Hyperlocal grocery delivery app (React Native CLI + TypeScript, no Expo) with
three roles: **Customer**, **Store Owner**, **Delivery Agent**.

## 1. Prerequisites

- Node >= 22.11, JDK 17, Android Studio + SDK, Xcode + CocoaPods (macOS)
- A Firebase project (Firestore, Auth, Storage, Cloud Functions, Cloud Messaging)
- A Google Maps API key (Maps SDK for Android + iOS, Geocoding API)
- A Razorpay account (test key id)

## 2. Install JS dependencies

```bash
npm install
cd ios && pod install && cd ..   # macOS only
```

## 3. Firebase native config

1. Create the Firebase project and register an **Android** app with package
   name `com.hyperlocalgrocery` and an **iOS** app.
2. Download and place the config files (these are git-ignored):
   - `android/app/google-services.json`  (template: `*.example`)
   - `ios/HyperlocalGrocery/GoogleService-Info.plist`  (template: `*.example`)
   - In Xcode, drag `GoogleService-Info.plist` into the `HyperlocalGrocery`
     target so it is bundled.
3. Enable **Phone** sign-in under Authentication → Sign-in method. Add test
   phone numbers for development.
4. Deploy Firestore rules, indexes and Storage rules:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

## 4. Keys & configuration

Edit [`src/constants/config.ts`](src/constants/config.ts):

| Key | Where to get it |
| --- | --- |
| `RAZORPAY_KEY_ID` | Razorpay dashboard → API keys |
| `GOOGLE_MAPS_API_KEY` | Google Cloud console |
| `CLOUD_FUNCTIONS_BASE_URL` | After deploying functions |

Also add the Maps key natively:
- **Android:** `android/app/src/main/AndroidManifest.xml` →
  `com.google.android.geo.API_KEY`
- **iOS:** uses Apple Maps by default; no key needed unless you switch the
  provider to Google.

## 5. Cloud Functions

```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```

Functions provided:
- `onOrderCreated` — notify the store owner of a new order (online orders are
  announced only once payment is verified)
- `onOrderStatusChange` — notify the customer on every status change
- `onOrderPacked` — auto-assign the nearest available delivery agent
- `assignAgent` — callable HTTPS for manual (re)assignment
- `createRazorpayOrder` — callable; creates a Razorpay order so Checkout has a
  real `order_id` (payments without one are auto-refunded)
- `verifyRazorpayPayment` — callable; verifies the payment signature server-side
  and is the **only** path that marks an online order `paid`
- `razorpayWebhook` — HTTPS webhook backstop for `payment.captured` / `order.paid`

### Razorpay secrets

Order creation and verification need your Razorpay keys, kept in Secret Manager
(never in `config.ts`). Set them once:

```bash
firebase functions:secrets:set RAZORPAY_KEY_ID         # rzp_test_… / rzp_live_…
firebase functions:secrets:set RAZORPAY_KEY_SECRET     # key secret
firebase functions:secrets:set RAZORPAY_WEBHOOK_SECRET # webhook signing secret
```

For the local emulator, copy `functions/.env.example` to `functions/.secret.local`
(git-ignored) and fill in your **test-mode** values.

After deploying, register the webhook in the Razorpay Dashboard → Settings →
Webhooks, pointing at the `razorpayWebhook` function URL, subscribed to
`payment.captured` and `order.paid`, using `RAZORPAY_WEBHOOK_SECRET`.

### Payment flow (online / Razorpay)

1. App calls `createRazorpayOrder` → gets a Razorpay `order_id` + public key id.
2. App opens the native Checkout sheet with that `order_id`.
3. App writes the Firestore order (`paymentStatus: 'pending'`) with the Razorpay ids.
4. App calls `verifyRazorpayPayment` → the server checks the HMAC-SHA256
   signature and flips the order to `paid`. Firestore rules forbid clients from
   setting an online order to `paid`, so a forged success response can't fake one.

> **Pricing note:** the charged amount is derived from the cart on the client.
> For full anti-tampering, recompute the order total server-side inside
> `createRazorpayOrder` from the products in Firestore before creating the order.

## 6. Run

```bash
npm start              # Metro
npm run android        # or
npm run ios
```

## 7. Permissions wired up

- **Android** (`AndroidManifest.xml`): INTERNET, ACCESS_FINE/COARSE_LOCATION,
  CAMERA, READ_EXTERNAL_STORAGE / READ_MEDIA_IMAGES, VIBRATE,
  RECEIVE_BOOT_COMPLETED, POST_NOTIFICATIONS.
- **iOS** (`Info.plist`): NSLocationWhenInUse, NSCamera, NSPhotoLibrary usage
  descriptions; `react-native-permissions` handlers configured in the `Podfile`.

## 8. Project structure

```
src/
  screens/{auth,customer,owner,agent}   # all UI screens
  components/{ui,shared}                # reusable components
  navigation/                           # Root + Auth + role navigators
  store/                                # Zustand stores
  services/                             # Firebase + 3rd-party integrations
  hooks/                                # data hooks
  utils/  constants/  types/  i18n/     # helpers, config, types, translations
functions/                             # Firebase Cloud Functions
firestore.rules  storage.rules  firestore.indexes.json
```

## Notes

- The **delivery OTP** (`order.deliveryOTP`) is the 4-digit code the customer
  shares with the agent — separate from the Firebase phone-auth SMS OTP.
- Nearby store discovery uses **geohash** range queries (`geofire-common`) with
  a client-side distance filter.
- Slot booking is an atomic Firestore **transaction** that rejects full slots.

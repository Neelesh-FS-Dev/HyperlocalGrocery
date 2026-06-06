# KiranaGo — Hyperlocal Grocery Delivery

A React Native CLI + TypeScript app (no Expo) connecting **Customers**, **Kirana
Store Owners** and **Delivery Agents** for fast neighbourhood grocery delivery.

> 📘 **Setup & configuration:** see [SETUP.md](SETUP.md) for the full
> Firebase / Maps / Razorpay / native build instructions.

## Tech stack

| Area | Library |
| --- | --- |
| Navigation | React Navigation v6 (Stack + Bottom Tabs + Drawer) |
| State | Zustand (with persistence) |
| Backend | Firebase — Auth, Firestore, Storage, Messaging, Cloud Functions |
| Payments | react-native-razorpay |
| Maps & location | react-native-maps, @react-native-community/geolocation, react-native-permissions |
| Geo queries | geofire-common (geohash) |
| Notifications | @react-native-firebase/messaging + Notifee |
| UI | react-native-paper, vector-icons, @gorhom/bottom-sheet, toast-message |
| i18n | react-i18next (English + Hindi) |

## Roles & flows

- **Customer:** browse nearby stores (5 km geohash radius) → store detail with
  live stock → cart → slot picking → checkout (Razorpay/COD) → live order
  tracking with delivery OTP.
- **Store Owner:** dashboard with today's stats + open/close toggle → real-time
  order management (accept / pack / dispatch) → inventory with inline stock edit
  → add product (image upload) → delivery slot settings → earnings.
- **Delivery Agent:** availability toggle → assigned deliveries → active delivery
  with map navigation + OTP verification → earnings.

## Project structure

```
src/
  screens/{auth,customer,owner,agent}
  components/{ui,shared}
  navigation/        store/        services/
  hooks/             utils/        constants/
  types/             i18n/
functions/           # Firebase Cloud Functions (notifications + agent assign)
```

## Develop

```bash
npm install
cd ios && pod install && cd ..      # macOS
npm start                           # Metro
npm run android   # or  npm run ios

npm run typecheck                   # tsc --noEmit
npm test                            # jest
npm run lint                        # eslint
```

## Key implementation details

- **Geohash nearby search** — `storeService.getNearbyStores` runs geofire range
  queries then filters by exact distance.
- **Atomic slot booking** — `orderService.createOrder` books the slot and writes
  the order in a single Firestore transaction, rejecting full slots.
- **Delivery OTP** — generated per order; the customer shares it and the agent
  verifies it to complete delivery and credit earnings.
- **Real-time everywhere** — stores, products and orders use `onSnapshot`
  subscriptions.
- **Cloud Functions** — push notifications on order create/status-change and
  nearest-available-agent auto-assignment on pack.

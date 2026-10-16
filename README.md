# ♿ COMP5216-2026-GP-11 — Clearance

![Expo SDK 57](https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-FFCA28?logo=firebase&logoColor=black)

**Measure it, don't rate it.**
A mobile app that lets anyone record what a building entrance is _actually_ like — ramp gradient and doorway width, measured with the phone — and share it on a map. Mobility aid users can then decide whether a venue is usable **before** they travel.

> **Why entrances, not venues?** The step is usually at the front and the ramp is often down a lane at the back. Each entrance gets its own record.

**UN SDG alignment:** 10 — Reduced Inequalities · 11 — Sustainable Cities and Communities

---

## 🔑 Demo account

| Email                | Password   |
| -------------------- | ---------- |
| `demo@clearance.app` | `demo1234` |

The account exists in our Firebase project, so it works with the configuration file submitted on Canvas. With your own Firebase project, create an account from the sign-in screen (**Create an account**).

---

## 📱 Mobile technologies

| Technology                            | Used for                                                                     |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| 🧭 **Motion sensors** (accelerometer) | Ramp gradient, from the phone resting on the slope                           |
| 📍 **Geolocation**                    | The user on the map, distance to each venue, and the position of a reading   |
| 💾 **Offline storage**                | Readings saved without a connection are kept on the phone and uploaded later |
| 🌐 **Mobile data**                    | Shared venues and readings (Firestore), sign-in, place search                |
| 📷 **Camera**                         | _In progress_ — doorway width                                                |

---

## ✨ Features and current status

| Feature                    | Status       | Notes                                                                                        |
| -------------------------- | ------------ | -------------------------------------------------------------------------------------------- |
| Sign-in and registration   | ✅ Working   | Firebase Authentication (email and password); the session persists between launches          |
| Map of nearby venues       | ✅ Working   | User location, distance to each venue, a preview card with the headline numbers              |
| Place search               | ✅ Working   | Measured venues first, then other places from OpenStreetMap                                  |
| Adding a venue             | ✅ Working   | Measuring a place found through search adds it to the map                                    |
| Venue and entrance details | ✅ Working   | One card per entrance, with each visitor reading, its date and note                          |
| Ramp gradient measurement  | ✅ Working   | Accelerometer, averaged over two seconds; per-phone calibration in Settings                  |
| 1:14 warning               | ✅ Working   | AS 1428.1 limit, shown in words as well as colour                                            |
| Review and save a reading  | ✅ Working   | Attaches the GPS position; asks if the reading is more than 200 m from the venue             |
| Confirmations and verified | ✅ Working   | Readings of the same entrance add up; a venue is verified once an entrance has two           |
| Offline readings           | ✅ Working   | Kept on the phone and uploaded when a screen next loads; Settings shows how many are waiting |
| Saved venues               | ✅ Working   | Stored on the account, or on the phone without one                                           |
| Doorway width measurement  | 🟡 Simulated | The two-point flow works but the width is a fixed 91 cm until the camera is connected        |

✅ working · 🟡 partially working · ⬜ not started

---

## 🚀 Getting started

**You need:** Node.js 22.18 or newer, and **Expo Go** for SDK 57 on a phone.

1. Clone and install:

   ```bash
   git clone https://github.sydney.edu.au/COMP5216-2026-S2/COMP5216-2026-GP-11.git
   cd COMP5216-2026-GP-11
   npm install
   ```

2. Add the Firebase configuration. Copy `.env.example` to `.env` and fill in the six values — use the configuration file submitted on Canvas, or your own project (see [Firebase setup](#-firebase-setup)). `.env` is ignored by git; never commit it.

3. Start the app and scan the QR code with Expo Go:

   ```bash
   npx expo start
   ```

4. Sign in with the [demo account](#-demo-account).

- **Expo Go asks you to sign in?** Run `npx expo login` and sign in to the same Expo account under Expo Go's _Profile_ tab.
- **Phone and laptop on a network that blocks devices from reaching each other** (common on university Wi-Fi)? Use `npx expo start --tunnel`.
- **Changed `.env`?** Restart with `npx expo start --clear`; the values are built into the bundle.
- **No `.env` at all?** The app still runs: sign-in is skipped, the map shows the venues in `constants/demo-data.ts`, and readings stay on the phone.

---

## 🔥 Firebase setup

To run against your own Firebase project instead of ours:

1. Create a project in the [Firebase console](https://console.firebase.google.com/) and add a **Web app**. Its config gives the six `EXPO_PUBLIC_FIREBASE_*` values for `.env`.
2. **Firestore Database** → create a database (we use `australia-southeast1`).
3. **Firestore → Rules** → paste the contents of [`firestore.rules`](firestore.rules) and publish.
4. **Authentication → Sign-in method** → enable **Email/Password**.
5. Load the demo venues and readings:

   ```bash
   npm run seed
   ```

   It writes `constants/demo-data.ts` under fixed ids, so it is safe to run again. It never deletes.

The Firebase web config is public by design: access is controlled by the Firestore rules, not by hiding the keys.

---

## 🗄️ Data

### Firestore collections

**`venues/{venueId}`** — places on the map. Seeded venues use readable ids (`king-st-thai`); venues added from search use `osm-` plus the OpenStreetMap id, so the same place is never added twice.

| Field        | Type                      | Notes                                                                                    |
| ------------ | ------------------------- | ---------------------------------------------------------------------------------------- |
| `name`       | string                    |                                                                                          |
| `category`   | string                    | `Restaurant`, `Cafe`, `Shop`, `Community`, …                                             |
| `address`    | string                    |                                                                                          |
| `coordinate` | `{ latitude, longitude }` |                                                                                          |
| `entrances`  | array                     | Seeded venues only: `{ id, name, location, doorwayWidthCm?, rampRatio?, confirmations }` |

**`measurements/{measurementId}`** — one reading of one entrance. The id is generated on the phone, so a reading retried after a dropped connection is still one document.

| Field            | Type                      | Notes                                        |
| ---------------- | ------------------------- | -------------------------------------------- |
| `venueKey`       | string                    | The venue's id                               |
| `venueName`      | string                    |                                              |
| `entranceName`   | string                    | Readings with the same name are one entrance |
| `kind`           | `'ramp'` \| `'doorway'`   |                                              |
| `rampRatio`      | string                    | Ramp only, e.g. `1:15`                       |
| `degrees`        | number                    | Ramp only                                    |
| `doorwayWidthCm` | number                    | Doorway only                                 |
| `notes`          | string                    | Optional                                     |
| `coordinate`     | `{ latitude, longitude }` | Where the phone was, if location was allowed |
| `accuracyM`      | number                    | GPS accuracy in metres                       |
| `createdAt`      | number                    | Milliseconds since epoch                     |
| `createdBy`      | string                    | Firebase user id, if signed in               |

**`users/{uid}`** — `{ saved: string[] }`, the ids of the venues a user has saved.

### Rules (`firestore.rules`)

| Collection     | Read       | Create | Update                    | Delete |
| -------------- | ---------- | ------ | ------------------------- | ------ |
| `venues`       | anyone     | anyone | anyone                    | no     |
| `measurements` | anyone     | anyone | only an identical rewrite | no     |
| `users/{uid}`  | owner only | owner  | owner                     | owner  |

A reading cannot be edited or deleted once recorded. The identical rewrite is what lets an offline reading be retried.

### On the phone (AsyncStorage)

| Key                      | Holds                                                |
| ------------------------ | ---------------------------------------------------- |
| `clearance.measurements` | Readings waiting to be uploaded                      |
| `clearance.saved`        | Saved venues when no account is signed in            |
| `clearance.calibration`  | This phone's flat-surface reading, for ramp accuracy |

---

## 🧩 Key components

### Screens (`app/`, file-based routing)

| Route              | File                        | Purpose                                         |
| ------------------ | --------------------------- | ----------------------------------------------- |
| `/sign-in`         | `app/sign-in.tsx`           | Sign in or create an account                    |
| `/` (Explore)      | `app/(tabs)/index.tsx`      | Map of venues and the preview card              |
| `/favourites`      | `app/(tabs)/favourites.tsx` | Saved venues                                    |
| `/settings`        | `app/(tabs)/settings.tsx`   | Account, offline queue, calibration             |
| `/search`          | `app/search.tsx`            | Search measured venues and OpenStreetMap places |
| `/venue/[id]`      | `app/venue/[id].tsx`        | A venue's entrances and readings                |
| `/measure`         | `app/measure/index.tsx`     | Choose ramp or doorway                          |
| `/measure/ramp`    | `app/measure/ramp.tsx`      | Live ramp reading from the accelerometer        |
| `/measure/doorway` | `app/measure/doorway.tsx`   | Doorway width (simulated)                       |
| `/review`          | `app/review.tsx`            | Name the entrance, attach the position, save    |

`app/(tabs)/_layout.tsx` sends signed-out users to `/sign-in`.

### Logic (`lib/`, `hooks/`)

| Module                       | Responsibility                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `lib/firebase.ts`            | Initialises Firebase from `.env`; `db` is `null` without a config                  |
| `lib/auth.ts`                | Sign-in, registration, sign-out and the `useSession` hook                          |
| `lib/venues.ts`              | Reads venues, adds new ones, counts entrances and confirmations, the verified rule |
| `lib/measurements.ts`        | Saves readings, the offline queue and its upload, per-venue and all-venue reads    |
| `lib/saved.ts`               | Saved venues, on the account or the phone                                          |
| `lib/standards.ts`           | The 1:14 ramp rule and its plain-language verdict                                  |
| `lib/calibration.ts`         | Stores this phone's flat-surface reading                                           |
| `lib/osm-search.ts`          | Place search over OpenStreetMap (Photon)                                           |
| `hooks/use-ramp-gradient.ts` | Accelerometer sampling: averages 2 s at 10 Hz and holds the value once it settles  |
| `hooks/use-user-location.ts` | Location permission, the current position and distances                            |
| `hooks/use-place-search.ts`  | Debounced search as the user types                                                 |

### UI (`components/`, `constants/`)

| File                           | Contents                                                          |
| ------------------------------ | ----------------------------------------------------------------- |
| `components/ui.tsx`            | `AppButton`, `Field`, `Card`, `Pill`, `BrandMark`                 |
| `components/screen.tsx`        | Screen wrapper: safe area, title, spacing                         |
| `components/venue-map.tsx`     | Map with venue pins (`venue-map.web.tsx` shows a list on the web) |
| `components/venue-preview.tsx` | The card under the map                                            |
| `constants/theme.ts`           | Light and dark colour tokens, spacing                             |
| `constants/demo-data.ts`       | Seed venues and readings                                          |

### How a reading becomes data

1. **Measure.** The ramp screen averages the accelerometer for two seconds and holds the reading once it settles. A calibrated phone is measured from its own flat reading, which cancels the camera bump.
2. **Review.** The user names the entrance — tapping one already recorded at the venue — and the phone's position is attached.
3. **Save.** The reading is written to Firestore. If that fails within 8 seconds it is kept on the phone and uploaded the next time a venue or Settings screen loads. The first reading of a place found through search also creates its venue.
4. **Count.** On the venue screen, readings join the entrance with the same name. Its confirmations are the seeded count plus those readings, and two confirmations mark the venue verified.

---

## 📚 Libraries

| Library                                     | Used for                                          |
| ------------------------------------------- | ------------------------------------------------- |
| `expo` (SDK 57), `expo-router`              | App framework and file-based navigation           |
| `react-native` 0.86, `react` 19             | UI                                                |
| `expo-sensors`                              | Accelerometer for ramp gradient                   |
| `expo-location`                             | Location permission and position                  |
| `react-native-maps`                         | Map (Google Maps on Android, Apple Maps on iOS)   |
| `firebase` 13                               | Firestore and Authentication                      |
| `@react-native-async-storage/async-storage` | Offline queue, saved venues, calibration, session |
| `expo-constants`                            | App version shown in Settings                     |
| `@expo/vector-icons`                        | Icons (Ionicons)                                  |
| TypeScript, ESLint, Prettier, Husky         | Type checking, linting, formatting on commit      |

**Services:** Firebase (Firestore, Authentication) · OpenStreetMap through [Photon](https://photon.komoot.io) for search, no key needed. Search results are © OpenStreetMap contributors (ODbL).

---

## 📋 TODO

- [ ] Measure doorway width with the camera (AR), replacing the fixed value
- [ ] Let users enter their chair width and label doorways as _fits_ / _too narrow_
- [ ] Add a lift section (availability and internal dimensions)
- [ ] Attach an optional photo to a reading

---

## 🧱 Current challenges

- **Doorway width needs AR.** Measuring a width from the camera needs depth or a reference scale. AR libraries need a development build rather than Expo Go, which the whole team uses for testing.
- **Entrance names are free text.** Readings only add up when they use the same name. Review offers the names already recorded at the venue, but a new spelling still starts a new entrance.

---

## 🛠️ Scripts

| Command              | What it does                                    |
| -------------------- | ----------------------------------------------- |
| `npm start`          | Run the app                                     |
| `npm run seed`       | Write the demo venues and readings to Firestore |
| `npm run typecheck`  | TypeScript check, no emit                       |
| `npm run lint`       | ESLint                                          |
| `npm run format`     | Prettier over the repo                          |
| `npm run doctor`     | Check the project against Expo's diagnostics    |
| `npm run deps:check` | Check dependency versions against the SDK       |

`npm install` also installs git hooks, so **Prettier runs on every commit**. If a commit reformats your file, that's the hook, not a conflict.

---

## 👩‍💻 Contributing

- One branch per piece of work, then a pull request: `feature/chair-width`.
- Screens are plain functions in `app/`; the filename is the route. Wrap content in `Screen` for the safe area and title.
- Set `accessibilityRole` and `accessibilityLabel` on anything interactive, keep touch targets at least 44 px, and never signal pass or fail by colour alone. This is an accessibility app.
- Use the theme tokens in `constants/theme.ts` through `useThemeColor`, not raw colours, so screens work in light and dark mode.
- Shared types go in `types/index.ts`.
- Never commit `.env`, keys, `node_modules` or build output.

---

## 👥 Team

Aman Abraham · Akshat Mathur · Kshitij Potdar · Hak Soo Kim

_COMP4216/COMP5216 Mobile Computing, University of Sydney, Semester 2 2026_

<img src="assets/images/icon.png" width="96" alt="Clearance app icon: a doorway with an arrow measuring its width" />

# Clearance

COMP5216-2026-GP-11

![Expo SDK 57](https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%2B%20Auth-FFCA28?logo=firebase&logoColor=black)

Clearance lets anyone measure a building entrance with their phone (ramp gradient and doorway width), report whether the upper floors can be reached, and share it on a map. Wheelchair and mobility aid users can check a venue before they travel, and measure the places they visit to help the next person.

The more people measure an entrance, the more it can be trusted. Instead of a yes-or-no "accessible" label, people see the actual numbers and judge them against their own chair.

Each entrance has its own record, since doors at the same venue can differ in width, steps and ramps.

UN Sustainable Development Goals: 10 (Reduced Inequalities) and 11 (Sustainable Cities and Communities).

## Demo account

| Email                | Password   |
| -------------------- | ---------- |
| `demo@clearance.app` | `demo1234` |

The account exists in our Firebase project, so it works with the configuration file submitted on Canvas. You can also create your own account from the sign-in screen (**Create an account**).

The demo data is 13 venues in Sydney's inner west, around Newtown, Camperdown, Glebe, Erskineville and Darlington. The map opens on your location, so from elsewhere, zoom out towards Newtown or search for a suburb such as "Newtown". Good places to start: Station Street Pharmacy (two entrances that differ), The Abercrombie Arms (a narrow side door) and Missenden Road Medical Centre (lift reports that disagree).

### Testing without a phone or outside Sydney

- **Location.** The map opens where the device is. On the Android emulator, set it to Newtown under _Extended controls (⋯) → Location_, or run `adb emu geo fix 151.1790 -33.8970`. Searching "Newtown" also works from anywhere.
- **Ramp gradient.** On the emulator, tilt the virtual phone under _Extended controls → Virtual sensors_ before pressing **Start measurement**. On a phone, rest it on any slope or a book.
- **Doorway width.** Needs a phone with ARKit or ARCore; emulators and the iOS Simulator have no AR camera.
- **Offline readings.** Turn on airplane mode, save a reading, then turn it off; Settings shows how many readings are waiting until they upload.

## Mobile technologies

| Technology                     | Used for                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------- |
| Motion sensors (accelerometer) | Ramp gradient, from the phone resting on the slope                           |
| Geolocation                    | The user on the map, distance to each venue, and the position of a reading   |
| Offline storage                | Readings saved without a connection are kept on the phone and uploaded later |
| Mobile data                    | Shared venues and readings (Firestore), sign-in, place search                |
| Augmented reality (camera)     | Doorway width from two points on the live camera view (ARKit / ARCore)       |

## Features and current status

| Feature                    | Status  | Notes                                                                                                                 |
| -------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| Sign-in and registration   | Working | Firebase Authentication (email and password); the session persists between launches                                   |
| Map of nearby venues       | Working | Centres on the user, distance to each venue, a preview card with the headline numbers                                 |
| Place search               | Working | Measured venues first, then other places from OpenStreetMap                                                           |
| Adding a venue             | Working | Measuring a place found through search adds it to the map                                                             |
| Venue and entrance details | Working | One card per entrance, with each visitor reading, its date and note                                                   |
| Ramp gradient measurement  | Working | Accelerometer, averaged over two seconds; per-phone calibration in Settings                                           |
| 1:14 warning               | Working | AS 1428.1 limit, shown in words as well as colour                                                                     |
| Doorway width measurement  | Working | AR: aim at each side of the frame and tap                                                                             |
| Chair width and fit        | Working | Enter your chair width in Settings; each doorway then says _fits_ or _too narrow_                                     |
| Lift reports               | Working | Visitors report whether upper floors can be reached and how big the lift looks: fits a wheelchair, small, or not sure |
| Review and save a reading  | Working | Attaches the GPS position; asks if the reading is more than 200 m from the venue                                      |
| Confirmations and verified | Working | Readings of the same entrance add up; a venue is verified once an entrance has two                                    |
| Offline readings           | Working | Kept on the phone and uploaded when a screen next loads; Settings shows how many are waiting                          |
| Saved venues               | Working | Stored on the account, or on the phone without one                                                                    |

## Getting started

The app runs as a development build: Expo Go cannot load the AR module used for doorway measurement, and the App Store's Expo Go has moved to SDK 58.

**You need:** Node.js 22.18 or newer, and either an Android phone with ARCore plus Android Studio (for the Android SDK), or an iPhone 6s or newer plus a Mac with Xcode. No phone? An Android emulator from Android Studio runs everything except doorway measurement, which needs a real camera (see [Testing without a phone or outside Sydney](#testing-without-a-phone-or-outside-sydney)).

1. Clone into a folder whose path has no spaces (the iOS build fails when it has one), and install:

   ```bash
   git clone https://github.sydney.edu.au/COMP5216-2026-S2/COMP5216-2026-GP-11.git
   cd COMP5216-2026-GP-11
   git checkout v2.2
   npm install
   ```

2. Add the Firebase configuration. Unzip the secrets file submitted on Canvas, rename `secrets.env` back to `.env` and place it in the repository root, next to `package.json`. It holds the six `EXPO_PUBLIC_FIREBASE_*` values that `lib/firebase.ts` reads to connect to Firestore and Authentication, and `GOOGLE_MAPS_API_KEY_ANDROID`, which `app.config.ts` builds into the Android app so Google Maps can load (iOS uses Apple Maps and needs no key). To use your own project instead, copy `.env.example` to `.env` and fill it in (see [Firebase setup](#firebase-setup)). `.env` is ignored by git; never commit it.

3. Build the app onto a phone connected by USB, or an emulator:
   - **Android:** turn on USB debugging, then run `npx expo run:android --device`.
   - **Android emulator:** start a device from Android Studio (_Device Manager_, an image with Google APIs), then run `npx expo run:android`.
   - **iPhone:** sign in under _Xcode → Settings → Accounts_ (a free Apple ID works). Turn on _Developer Mode_ on the phone, then run `npx expo run:ios --device`. On first launch, trust the developer under _Settings → General → VPN & Device Management_.

   The first build takes 10–20 minutes and starts the bundler when it finishes. After that, `npx expo start` is enough until a native library changes.

4. Sign in with the [demo account](#demo-account).

If something goes wrong:

- **iPhone says Developer Mode is disabled?** Turn it on under _Settings → Privacy & Security_, restart, and confirm when the phone asks again.
- **Signing fails?** Sign in again under _Xcode → Settings → Accounts_.
- **macOS asks for a password during the build?** That is the keychain; enter your Mac login password and choose _Always Allow_.
- **Android: no USB debugging option?** Turn on Developer options first (tap _Build number_ seven times under _About phone_), and allow debugging when the phone asks.
- **The app shows a red screen or cannot load?** Keep the phone and computer on the same Wi-Fi, and make sure nothing else is using port 8081.
- **Phone and laptop on a network that blocks devices from reaching each other** (common on university Wi-Fi)? Use `npx expo start --tunnel`.
- **Changed `.env`?** Restart with `npx expo start --clear`; the values are built into the bundle. A new `GOOGLE_MAPS_API_KEY_ANDROID` needs a rebuild with `npx expo run:android`.
- **Android map is blank?** The build has no `GOOGLE_MAPS_API_KEY_ANDROID`. Add it to `.env` and rebuild.
- **No `.env` at all?** The app still runs: sign-in is skipped, the map shows the venues in `constants/demo-data.ts`, and readings stay on the phone.

## Firebase setup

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

## Data

### Firestore collections

**`venues/{venueId}`**: places on the map. Seeded venues use readable ids (`king-st-thai`); venues added from search use `osm-` plus the OpenStreetMap id, so the same place is never added twice.

| Field        | Type                      | Notes                                                                                    |
| ------------ | ------------------------- | ---------------------------------------------------------------------------------------- |
| `name`       | string                    |                                                                                          |
| `category`   | string                    | `Restaurant`, `Cafe`, `Shop`, `Community`, …                                             |
| `address`    | string                    |                                                                                          |
| `coordinate` | `{ latitude, longitude }` |                                                                                          |
| `entrances`  | array                     | Seeded venues only: `{ id, name, location, doorwayWidthCm?, rampRatio?, confirmations }` |

**`measurements/{measurementId}`**: one reading of one entrance, or one lift report for a venue. The id is generated on the phone, so a reading retried after a dropped connection is still one document.

| Field            | Type                                          | Notes                                                                       |
| ---------------- | --------------------------------------------- | --------------------------------------------------------------------------- |
| `venueKey`       | string                                        | The venue's id                                                              |
| `venueName`      | string                                        |                                                                             |
| `entranceName`   | string                                        | Readings with the same name are one entrance; `Lift` for lift reports       |
| `kind`           | `'ramp'` \| `'doorway'` \| `'lift'`           |                                                                             |
| `rampRatio`      | string                                        | Ramp only, e.g. `1:15`                                                      |
| `degrees`        | number                                        | Ramp only                                                                   |
| `doorwayWidthCm` | number                                        | Doorway only                                                                |
| `liftStatus`     | `'available'` \| `'none'` \| `'single-level'` | Lift only                                                                   |
| `liftSize`       | `'wheelchair'` \| `'small'` \| `'unsure'`     | Lift only, when there is a lift; the visitor's judgement, not a measurement |
| `notes`          | string                                        | Optional                                                                    |
| `coordinate`     | `{ latitude, longitude }`                     | Where the phone was, if location was allowed                                |
| `accuracyM`      | number                                        | GPS accuracy in metres                                                      |
| `createdAt`      | number                                        | Milliseconds since epoch                                                    |
| `createdBy`      | string                                        | Firebase user id, if signed in                                              |

An example ramp reading (`measurements/seed-station-rear`):

```json
{
  "venueKey": "station-st-pharmacy",
  "venueName": "Station Street Pharmacy",
  "entranceName": "Rear lane",
  "kind": "ramp",
  "rampRatio": "1:12",
  "degrees": 4.8,
  "notes": "Gate is usually unlocked during opening hours.",
  "coordinate": { "latitude": -33.89556, "longitude": 151.18162 },
  "accuracyM": 9,
  "createdAt": 1791610800000
}
```

**`users/{uid}`**: `{ saved: string[] }`, the ids of the venues a user has saved.

### Rules (`firestore.rules`)

| Collection     | Read       | Create | Update                    | Delete |
| -------------- | ---------- | ------ | ------------------------- | ------ |
| `venues`       | anyone     | anyone | anyone                    | no     |
| `measurements` | anyone     | anyone | only an identical rewrite | no     |
| `users/{uid}`  | owner only | owner  | owner                     | owner  |

A reading cannot be edited or deleted once recorded. The identical rewrite is what lets an offline reading be retried.

**Indexes:** none to create. The only query is measurements by `venueKey` (equality on one field), which Firestore indexes automatically.

### On the phone (AsyncStorage)

| Key                      | Holds                                                |
| ------------------------ | ---------------------------------------------------- |
| `clearance.measurements` | Readings waiting to be uploaded                      |
| `clearance.saved`        | Saved venues when no account is signed in            |
| `clearance.calibration`  | This phone's flat-surface reading, for ramp accuracy |
| `clearance.chairWidthCm` | The user's wheelchair width                          |

## Key components

### Screens (`app/`, file-based routing)

| Route              | File                        | Purpose                                                      |
| ------------------ | --------------------------- | ------------------------------------------------------------ |
| `/sign-in`         | `app/sign-in.tsx`           | Sign in or create an account                                 |
| `/` (Explore)      | `app/(tabs)/index.tsx`      | Map of venues and the preview card                           |
| `/favourites`      | `app/(tabs)/favourites.tsx` | Saved venues                                                 |
| `/settings`        | `app/(tabs)/settings.tsx`   | Account, offline queue, calibration, chair width             |
| `/search`          | `app/search.tsx`            | Search measured venues and OpenStreetMap places              |
| `/venue/[id]`      | `app/venue/[id].tsx`        | A venue's entrances and readings                             |
| `/measure`         | `app/measure/index.tsx`     | Choose ramp, doorway or lift                                 |
| `/measure/ramp`    | `app/measure/ramp.tsx`      | Live ramp reading from the accelerometer                     |
| `/measure/doorway` | `app/measure/doorway.tsx`   | Doorway width with AR (`components/doorway-measurement.tsx`) |
| `/measure/lift`    | `app/measure/lift.tsx`      | Report whether upper floors can be reached                   |
| `/review`          | `app/review.tsx`            | Name the entrance, attach the position, save                 |

`app/(tabs)/_layout.tsx` sends signed-out users to `/sign-in`.

### Logic (`lib/`, `hooks/`)

| Module                         | Responsibility                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `lib/firebase.ts`              | Initialises Firebase from `.env`; `db` is `null` without a config                   |
| `lib/auth.ts`                  | Sign-in, registration, sign-out and the `useSession` hook                           |
| `lib/venues.ts`                | Reads venues, adds new ones, counts entrances and confirmations, the verified rule  |
| `lib/measurements.ts`          | Saves readings, the offline queue and its upload, per-venue and all-venue reads     |
| `lib/saved.ts`                 | Saved venues, on the account or the phone                                           |
| `lib/standards.ts`             | The 1:14 ramp rule, doorway fit for a chair width, and lift verdicts in plain words |
| `lib/chair-width.ts`           | Stores the user's wheelchair width                                                  |
| `lib/doorway-measurement.ts`   | Geometry for AR points: averaging, outlier filtering, horizontal width              |
| `lib/calibration.ts`           | Stores this phone's flat-surface reading                                            |
| `lib/stored-value.ts`          | One value kept on the phone and shared by every screen (calibration, chair width)   |
| `lib/osm-search.ts`            | Place search over OpenStreetMap (Photon)                                            |
| `hooks/use-ramp-gradient.ts`   | Accelerometer sampling: averages 2 s at 10 Hz and holds the value once it settles   |
| `hooks/use-user-location.ts`   | Location permission, the current position and distances                             |
| `hooks/use-place-search.ts`    | Debounced search as the user types                                                  |
| `hooks/use-reveal-on-focus.ts` | Scrolls a focused field into view above the keyboard                                |
| `hooks/use-save-to-venue.ts`   | Shared by review and lift: the venue, the distance to it, and saving                |

### UI (`components/`, `constants/`)

| File                                 | Contents                                                          |
| ------------------------------------ | ----------------------------------------------------------------- |
| `components/ui.tsx`                  | `AppButton`, `Field`, `Card`, `Pill`, `BrandMark`                 |
| `components/screen.tsx`              | Screen wrapper: safe area, title, spacing                         |
| `components/venue-map.tsx`           | Map with venue pins (`venue-map.web.tsx` shows a list on the web) |
| `components/venue-preview.tsx`       | The card under the map                                            |
| `components/doorway-measurement.tsx` | AR scene, reticle and two-point flow (`.web.tsx`: a notice)       |
| `constants/theme.ts`                 | Light and dark colour tokens, spacing                             |
| `constants/demo-data.ts`             | Seed venues and readings                                          |

### How a reading becomes data

1. **Measure.** The ramp screen averages the accelerometer for two seconds and holds the reading once it settles. A calibrated phone is measured from its own flat reading, which cancels the camera bump. The doorway screen hit-tests the centre of the AR view, averages the last moments of aim on each side of the frame, and measures the horizontal distance between the two points, rejecting widths outside 40–300 cm.
2. **Review.** The user names the entrance, or taps one already recorded at the venue, and the phone's position is attached.
3. **Save.** The reading is written to Firestore. If that fails within 8 seconds it is kept on the phone and uploaded the next time a venue or Settings screen loads. The first reading of a place found through search also creates its venue.
4. **Count.** On the venue screen, readings join the entrance with the same name. Its confirmations are the seeded count plus those readings, and two confirmations mark the venue verified.

## Libraries

| Library                                     | Version    | Used for                                                       |
| ------------------------------------------- | ---------- | -------------------------------------------------------------- |
| `expo`, `expo-router`                       | SDK 57     | App framework and file-based navigation                        |
| `react-native`                              | 0.86       | UI                                                             |
| `react`                                     | 19.2       | UI                                                             |
| `expo-sensors`                              | SDK 57     | Accelerometer for ramp gradient                                |
| `@reactvision/react-viro`                   | 2.57       | AR (ARKit / ARCore) for doorway width                          |
| `expo-haptics`                              | SDK 57     | Feedback when an AR point is placed                            |
| `expo-location`                             | SDK 57     | Location permission and position                               |
| `react-native-maps`                         | 1.27       | Map (Google Maps on Android, Apple Maps on iOS)                |
| `firebase`                                  | 13         | Firestore and Authentication                                   |
| `@react-native-async-storage/async-storage` | 2.2        | Offline queue, saved venues, calibration, chair width, session |
| `expo-constants`                            | SDK 57     | App version shown in Settings                                  |
| `@expo/vector-icons`                        | 15         | Icons (Ionicons)                                               |
| TypeScript, ESLint, Prettier, Husky         | 6, 9, 3, 9 | Type checking, linting, formatting on commit                   |

**Services:** Firebase (Firestore, Authentication) · Google Maps SDK for Android for the map on Android, with its key in `.env` (iOS uses Apple Maps) · OpenStreetMap through [Photon](https://photon.komoot.io) for search, no key needed. Search results are © OpenStreetMap contributors (ODbL).

## TODO

- [ ] Attach an optional photo to a reading
- [ ] Measure the AR scale correction on more phones (now one Android phone and one iPhone)

## Current challenges

- **AR scale varies by phone.** ARCore read 6.5% short on our Android phone, so Android readings are corrected by that much. ARKit on an iPhone scattered a few centimetres either side of the tape with no steady bias, so iPhone readings are left as measured.
- **The app needs a development build.** Expo Go cannot load the AR module, and the App Store's Expo Go now targets SDK 58, which the AR library does not support yet, so the project stays on SDK 57.
- **Entrance names are free text.** Readings only add up when they use the same name. Review offers the names already recorded at the venue, but a new spelling still starts a new entrance.

## Scripts

| Command              | What it does                                    |
| -------------------- | ----------------------------------------------- |
| `npm start`          | Run the app                                     |
| `npm run seed`       | Write the demo venues and readings to Firestore |
| `npm run typecheck`  | TypeScript check, no emit                       |
| `npm run lint`       | ESLint                                          |
| `npm run format`     | Prettier over the repo                          |
| `npm run doctor`     | Check the project against Expo's diagnostics    |
| `npm run deps:check` | Check dependency versions against the SDK       |

`npm install` also installs git hooks, so Prettier runs on every commit and may reformat the files you commit.

## Contributing

- One branch per piece of work, then a pull request: `feature/chair-width`.
- Screens are plain functions in `app/`; the filename is the route. Wrap content in `Screen` for the safe area and title.
- Set `accessibilityRole` and `accessibilityLabel` on anything interactive, keep touch targets at least 44 pt (48 dp on Android; `hitSlop` can make up the difference), mark section titles as headers, and never signal pass or fail by colour alone.
- Use the theme tokens in `constants/theme.ts` through `useThemeColor`, not raw colours, so screens work in light and dark mode.
- Shared types go in `types/index.ts`.
- Never commit `.env`, keys, `node_modules` or build output.

## Team

Aman Abraham · Akshat Mathur · Kshitij Potdar · Hak Soo Kim

_COMP4216/COMP5216 Mobile Computing, University of Sydney, Semester 2 2026_

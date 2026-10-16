# ♿ COMP5216-2026-GP-11 — Clearance

![Expo SDK 57](https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Status](https://img.shields.io/badge/status-v1.0%20mid--progress-orange)

**Measure it, don't rate it.**
A mobile app that lets anyone record what a building entrance is _actually_ like — ramp gradient and doorway width, measured with the phone — and share it on a map. Mobility aid users can then decide whether a venue is usable **before** they travel.

> **Why entrances, not venues?** The step is usually at the front and the ramp is often down a lane at the back. Each entrance gets its own record.

**UN SDG alignment:** 10 — Reduced Inequalities · 11 — Sustainable Cities and Communities

---

## 📱 Mobile technologies

| Technology                            | Used for                                                |
| ------------------------------------- | ------------------------------------------------------- |
| 📍 **Geolocation**                    | Centres the map on the user and finds nearby venues     |
| 🧭 **Motion sensors** (accelerometer) | Ramp gradient, from the phone resting on the slope      |
| 📷 **Camera**                         | _Planned_ — doorway width, from left edge to right edge |
| 🌐 **Mobile data**                    | Place search over OpenStreetMap, shared venue data      |

---

## ✨ Features and current status

| Feature                          | Status     | Notes                                                     |
| -------------------------------- | ---------- | --------------------------------------------------------- |
| Login screen                     | 🟡 UI only | No backend authentication yet                             |
| Nearby venue map + user location | ✅ Working | Blue dot if location allowed; opens on Newtown otherwise  |
| Place search                     | ✅ Working | OpenStreetMap via Photon, measured venues listed first    |
| Saved venues                     | 🟡 UI only | Shows a fixed sample; saving and unsaving not implemented |
| Venue and entrance details       | ✅ Working | Local data                                                |
| Ramp gradient measurement        | ✅ Working | Accelerometer, averaged and held once it settles          |
| Doorway width measurement        | 🟡 UI only | Camera not yet connected                                  |
| Review and save a measurement    | ✅ Working | Saved to Firestore, or to the device without keys         |

✅ working · 🟡 partially working · ⬜ not started

---

## 🚀 Getting started

```bash
npm install
npx expo start
```

Then scan the QR code with **Expo Go** (SDK 57).

- **No API keys needed.** Config lives in `app.json`. If you ever need a key, copy `.env.example` to `.env` — never commit it.
- **Expo Go asks you to sign in?** Run `npx expo login` and sign in to the same account under Expo Go's _Profile_ tab.
- **iOS simulator has no location?** Set one under _Features → Location_.

---

## 🗺️ Maps and search

|                 |                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| **Map**         | `react-native-maps` — Google Maps on Android, Apple Maps on iOS. Both work in Expo Go without a key. |
| **Search**      | OpenStreetMap through Photon (`lib/osm-search.ts`). No key.                                          |
| **Attribution** | Results are © OpenStreetMap contributors (ODbL). Keep the credit on screen and in the report.        |

> ⚠️ Leaving Expo Go for a native Android build requires a Google Maps key in `app.json`, otherwise the map renders as a blank grey box.

---

## 📋 TODO (Phase 3)

**Connect the core hardware**

- [ ] Wire the accelerometer into the ramp gradient screen
- [ ] Wire the camera into the doorway width screen
- [ ] Replace local data with a shared backend, and add real login

**Changes from our Think Aloud study**

- [ ] List each entrance separately, with a description of where it is
- [ ] Show a warning when a ramp is steeper than 1:14
- [ ] Add a lift section (availability and internal dimensions)
- [ ] Let users enter their chair width and label doorways as _fits_ / _too narrow_
- [ ] Attach an optional photo to each measurement
- [ ] Declutter the measurement screen (remove the favourites control)

---

## 🧱 Current challenges

- **Venues added in the app need a connection to be seen.** Venues and readings live in Firestore, and measuring a place found through search adds it as a venue. Offline, the map falls back to the seeded list in `constants/demo-data.ts`, so a venue added in the app is missing from it until the connection returns; its readings are kept on the phone and upload then. Next: keep the last venue list on the phone.
- **Expo Go limits.** The accelerometer runs in Expo Go, but AR and background location need a custom native module and so a development build. We have stayed on Expo Go so the whole team can test instantly. Next: decide whether AR doorway measurement is worth the switch.
- **Google Maps on iOS** is one of those, so iOS shows Apple Maps instead. Acceptable for now; revisit if the two look too different to demo.
- **Web build.** `react-native-maps` is native-only, so the web version shows a venue list instead of the map. Next: decide whether web is in scope at all.
- **Doorway width is not measured.** It still returns a fixed value: estimating width from the camera needs a reference scale we do not have. Next: enter it by hand, and keep AR for a development build.
- **Ramp readings depend on calibration.** A camera bump shifts a reading by a degree or two, which matters at 1:14. Settings corrects it per handset, but an uncalibrated phone reads high.

---

## 🗂️ Project structure

```
app/            screens (file-based routing: a file here becomes a route)
components/     shared UI: Screen, themed text, venue map
constants/      theme.ts (colours, Space, Type) · map.ts (region, zoom)
hooks/          colour scheme, themed colour, user location, place search, ramp gradient
lib/            osm-search.ts · standards.ts (1:14 rule) · firebase.ts · measurements.ts · calibration.ts
types/          shared types, imported as `@/types`
assets/brand/   logo.svg, the source for the app icons
```

**Built with:** Expo SDK 57 · expo-router · TypeScript (strict) · light/dark theming · ESLint + Prettier

---

## 🛠️ Scripts

| Command              | What it does                                 |
| -------------------- | -------------------------------------------- |
| `npm start`          | Run the app                                  |
| `npm run typecheck`  | TypeScript check, no emit                    |
| `npm run lint`       | ESLint                                       |
| `npm run format`     | Prettier over the repo                       |
| `npm run doctor`     | Check the project against Expo's diagnostics |
| `npm run deps:check` | Check dependency versions against the SDK    |

`npm install` also installs git hooks, so **Prettier runs on every commit**. If a commit reformats your file, that's the hook, not a conflict.

---

## 👩‍💻 Contributing

**Screens** are plain functions in `app/`. The filename is the route.

```tsx
import { Screen } from '@/components/screen';

export default function Venue() {
  return (
    <Screen title="Venue" summary="Entrances are listed separately.">
      {/* screen content */}
    </Screen>
  );
}
```

- `Screen` handles the safe area, title and spacing.
- Set `accessibilityRole` and `accessibilityLabel` on anything interactive. This is an accessibility app, so we hold ourselves to it.
- Use theme tokens from `constants/theme.ts` (`primary`, `surface`, `muted`, `border`, `danger`, `success`, plus `Space` and `Type`) instead of raw values.
- Read colours through `useThemeColor` so screens work in light and dark mode.
- Type sizes are intentionally unscaled, so the system font size setting still applies.
- Shared types go in `types/index.ts` (empty on purpose; see the note in the file).

**Conventions**

- One branch per piece of work, then a pull request: `feature/map-screen`
- Prettier runs on save and on commit. Don't fight it.
- Never commit `.env`, API keys, `node_modules`, or build output.

---

## 👥 Team

Aman Abraham · Akshat Mathur · Kshitij Potdar · Hak Soo Kim

_COMP4216/COMP5216 Mobile Computing, University of Sydney, Semester 2 2026_

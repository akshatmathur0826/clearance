# COMP5216-2026-GP-11

A mobile app for finding and recording accessibility information about building
entrances. A contributor records what an entrance is actually like — measured
with the phone rather than rated by opinion — and shares it on a map, so the
next person can judge whether a venue is usable before travelling there.

Entrances are treated separately from venues, because the step is usually at the
front and the ramp is often down a lane at the back.

## Getting started

```bash
npm install
npx expo start
```

Runs in **Expo Go**, on **SDK 57**. No API keys are needed to run it.

Config lives in `app.json`. Copy `.env.example` to `.env` if you ever need a
key — never commit it.

If Expo Go refuses to open the dev server and asks you to sign in, run
`npx expo login` and sign in to the same account under Expo Go's Profile tab.

## What is set up

- Expo SDK 57, expo-router (file-based routing), TypeScript strict
- Light/dark theming with `Space` and `Type` scales
- `Screen` component for a consistent screen frame
- ESLint, Prettier, format-on-save, shared editor settings
- App icon and brand mark
- A map on the Explore tab, with the device's location
- Place search over OpenStreetMap, with measured venues listed first

The current demo has login, a nearby venue map, search, saved venues, entrance
details, measurement screens, and a review screen. It uses local data for now.
Camera measurement, sensors, and backend login still need to be connected
later.

## Maps and search

The map on the Explore tab is `react-native-maps`: Google Maps on Android,
Apple Maps on iOS. Both work in Expo Go with no key of your own.

Search runs on OpenStreetMap, through Photon (`lib/osm-search.ts`) — also no
key. Results are © OpenStreetMap contributors under the ODbL, so keep the
credit on screen and in the report. `lib/places.ts` is an unused Google Places
client, kept only so the report can compare the two.

The screen asks for location on first open and shows the blue dot if you
allow it. Declining is fine — the map opens on Newtown either way. On the iOS
simulator, set a position under _Features → Location_ or there is no fix to
show.

Nothing here needs an API key. One thing to know if the group ever leaves Expo
Go: a native Android build needs its own Google Maps key wired into `app.json`,
or the map renders as a blank grey box. Expo Go supplies one for us.

## Structure

```
app/            screens (file-based routing — a file here becomes a route)
components/     shared UI: Screen, themed text, venue map
constants/      theme.ts — colours, Space, Type; map.ts — region and zoom
hooks/          colour scheme, themed colour, user location, place search
lib/            osm-search.ts — place search; places.ts — unused Google client
types/          shared types, imported as `@/types`
assets/brand/   logo.svg, the source the app icons are generated from
```

## Scripts

|                      |                                              |
| -------------------- | -------------------------------------------- |
| `npm start`          | run the app                                  |
| `npm run typecheck`  | TypeScript, no emit                          |
| `npm run lint`       | ESLint                                       |
| `npm run format`     | Prettier over the repo                       |
| `npm run doctor`     | check the project against Expo's diagnostics |
| `npm run deps:check` | check dependency versions against the SDK    |

`npm install` also installs the git hooks, so **Prettier runs on every commit**.
If a commit reformats your file, that is the hook, not a conflict.

## Using the shared pieces

Screens are plain functions in `app/`. The filename is the route.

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

`Screen` handles the safe area, the title and the spacing. Set
`accessibilityRole` and `accessibilityLabel` on anything interactive.

Use the tokens in `constants/theme.ts` rather than raw values — `primary`,
`surface`, `muted`, `border`, `danger`, `success`, plus the `Space` and `Type`
scales. Read colours through `useThemeColor` so a screen works in both light and
dark. Type sizes are intentionally unscaled, so the system font size setting
still applies.

Shared types go in `types/index.ts`. It is empty on purpose — see the note in
the file.

## Conventions

- **Branch per piece of work**, then a pull request: `feature/map-screen`
- Prettier runs on save and on commit; don't fight it.
- Never commit `.env`, API keys, `node_modules`, or build output.

## Known constraints

- Anything needing a custom native module — AR, background location — does not
  run in Expo Go and requires a development build.
- Google Maps on iOS is one of those: Expo Go shows Apple Maps there instead.
- `react-native-maps` is native-only, so the web build shows a venue list in
  place of the map.

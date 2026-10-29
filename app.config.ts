import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json with values that must not be committed.
 *
 * Expo reads app.json first and hands it to this function, so everything
 * static stays there and only keys coming from .env belong here.
 */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Clearance',
  slug: config.slug ?? 'comp5216-2026-gp-11',
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      // Android draws the map with Google Maps, which will not load without it.
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY_ANDROID },
    },
  },
});

import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import { distanceBetween, NEAR_VENUE_M } from '@/constants/map';
import { useUserLocation } from '@/hooks/use-user-location';
import { addMeasurement, type NewMeasurement } from '@/lib/measurements';
import { parseVenue, rememberVenue, useVenue } from '@/lib/venues';

type Entry = Omit<NewMeasurement, 'venueKey' | 'coordinate' | 'accuracyM' | 'place'>;

/**
 * What the review and lift screens share: the venue being recorded (or the
 * searched place the first entry creates), how far the phone is from it, and
 * saving with the phone's position attached.
 */
export function useSaveToVenue(venueId: string, newVenue?: string) {
  const location = useUserLocation();
  const known = useVenue(venueId);
  const pendingVenue = known ? undefined : parseVenue(newVenue);
  const target = known ?? pendingVenue;
  const away =
    location.coordinate && target ? distanceBetween(location.coordinate, target.coordinate) : null;
  const [saving, setSaving] = useState(false);
  // State lands on the next render, so a fast second tap would otherwise save twice.
  const inFlight = useRef(false);

  async function save(entry: Entry, savedTitle: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    try {
      const destination = await addMeasurement({
        ...entry,
        venueKey: venueId,
        coordinate: location.coordinate,
        accuracyM: location.accuracy === undefined ? undefined : Math.round(location.accuracy),
        place: pendingVenue,
      });
      if (pendingVenue) rememberVenue({ ...pendingVenue, id: venueId, entrances: [] });
      // To the venue, where the new entry shows; its back button leads to the map.
      if (router.canDismiss()) router.dismissAll();
      router.push({ pathname: '/venue/[id]', params: { id: venueId } });
      Alert.alert(
        savedTitle,
        destination === 'shared'
          ? 'It is on the map for everyone now.'
          : 'It is saved on this phone and will upload on its own once you are back online.',
      );
    } catch {
      Alert.alert('Could not save', 'It was not recorded. Please try again.');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return {
    location,
    known,
    /** Null until both the phone's position and the venue are known. */
    away,
    farAway: away !== null && away > NEAR_VENUE_M,
    /** Saving needs a venue that exists or a place to create. */
    canSave: Boolean(venueId && target),
    saving,
    save,
  };
}

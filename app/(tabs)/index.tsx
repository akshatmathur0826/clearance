import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { VenueMap } from '@/components/venue-map';
import { VenuePreview } from '@/components/venue-preview';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useUserLocation } from '@/hooks/use-user-location';
import { useVenues } from '@/lib/venues';

export default function Explore() {
  // Nothing is selected until a pin is tapped, so the map opens on the whole
  // area rather than claiming one venue is the relevant one.
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const { granted, coordinate } = useUserLocation();
  const muted = useThemeColor({}, 'muted');
  const border = useThemeColor({}, 'border');

  const venues = useVenues();
  const venue = venues.find((item) => item.id === selectedId);

  return (
    <Screen
      title="Explore nearby"
      summary={`Measured accessibility details near ${venue?.name || 'your location'}`}
      scroll={false}>
      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Search venues"
        onPress={() => router.push('/search')}
        style={[styles.search, { borderColor: border }]}>
        <Ionicons name="search" size={20} color={muted} />
        <ThemedText tone="muted">Search venues or suburbs</ThemedText>
      </Pressable>

      <VenueMap
        venues={venues}
        selectedId={selectedId}
        onSelect={(next) => setSelectedId(next.id)}
        showsUserLocation={granted}
        userCoordinate={coordinate}
      />

      <VenuePreview venue={venue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
});

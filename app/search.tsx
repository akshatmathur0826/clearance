import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Card, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { usePlaceSearch } from '@/hooks/use-place-search';
import { useDistance, useUserLocation } from '@/hooks/use-user-location';
import { DEFAULT_REGION, distanceBetween } from '@/constants/map';
import { useReadingsByVenue } from '@/lib/measurements';
import {
  entranceLabel,
  entranceNames,
  isVerified,
  newVenueFrom,
  placeVenueId,
  useVenues,
} from '@/lib/venues';
import type { Coordinate } from '@/types';

export default function Search() {
  const [query, setQuery] = useState('');
  const text = useThemeColor({}, 'text');
  const border = useThemeColor({}, 'border');
  const surface = useThemeColor({}, 'surface');
  const muted = useThemeColor({}, 'muted');
  const primary = useThemeColor({}, 'primary');

  const venues = useVenues();
  const byVenue = useReadingsByVenue();
  const distanceTo = useDistance();
  const { coordinate } = useUserLocation();
  const near = coordinate ?? DEFAULT_REGION;

  // Nearest first. Without a fix there is nothing to measure from, so the
  // order is left as it came.
  const byDistance = <T extends { coordinate: Coordinate }>(items: T[]) =>
    coordinate
      ? [...items].sort(
          (a, b) =>
            distanceBetween(coordinate, a.coordinate) - distanceBetween(coordinate, b.coordinate),
        )
      : items;

  const measured = byDistance(
    venues.filter((venue) =>
      `${venue.name} ${venue.address} ${venue.category}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
  );

  // Other places from OpenStreetMap, minus those already measured.
  const { results, loading, error } = usePlaceSearch(query, near);
  // Matched by id, so two places with the same name stay apart; seeded venues
  // have their own ids and are matched by name.
  const venueIds = new Set(venues.map((venue) => venue.id));
  const seededNames = new Set(
    venues.filter((venue) => !venue.id.startsWith('osm-')).map((venue) => venue.name.toLowerCase()),
  );
  // Photon ranks by how well the name matches and treats `near` as a nudge, so
  // a close place can come after one 50 km away; sort here instead.
  const discovered = byDistance(
    results.filter(
      (place) => !venueIds.has(placeVenueId(place)) && !seededNames.has(place.name.toLowerCase()),
    ),
  );

  const searching = query.trim().length > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            hitSlop={4}
            style={styles.back}>
            <Ionicons name="arrow-back" size={25} color={primary} />
          </Pressable>
          <View style={[styles.search, { backgroundColor: surface, borderColor: border }]}>
            <Ionicons name="search" size={20} color={muted} />
            <TextInput
              autoFocus
              accessibilityLabel="Search venues"
              placeholder="Search venue or suburb"
              placeholderTextColor={muted}
              value={query}
              onChangeText={setQuery}
              style={[styles.input, { color: text }]}
            />
            {loading ? <ActivityIndicator size="small" color={muted} /> : null}
            {query && !loading ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={14}
                onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={20} color={muted} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Room for the keyboard, which stays up while results arrive. */}
        <ScrollView
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets>
          <ThemedText accessibilityRole="header" type="heading">
            {searching ? `${measured.length} measured` : 'Nearby venues'}
          </ThemedText>

          {measured.map((venue) => (
            <Pressable
              key={venue.id}
              accessibilityRole="button"
              accessibilityHint="Opens the venue's entrances and readings"
              onPress={() => router.push({ pathname: '/venue/[id]', params: { id: venue.id } })}>
              <Card style={styles.result}>
                <View style={[styles.resultIcon, { backgroundColor: primary + '15' }]}>
                  <Ionicons name="location-outline" size={22} color={primary} />
                </View>
                <View style={styles.resultCopy}>
                  <ThemedText type="heading">{venue.name}</ThemedText>
                  <ThemedText tone="muted">
                    {[distanceTo(venue.coordinate), venue.category].filter(Boolean).join(' · ')}
                  </ThemedText>
                  <View style={styles.tags}>
                    <Pill
                      label={entranceLabel(
                        entranceNames(venue, byVenue.get(venue.id) ?? []).length,
                      )}
                    />
                    {isVerified(venue, byVenue.get(venue.id)) ? (
                      <Pill label="Verified" icon="checkmark-circle" tone="success" />
                    ) : (
                      <Pill label="Needs details" tone="muted" />
                    )}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={22} color={primary} />
              </Card>
            </Pressable>
          ))}

          {searching && !measured.length ? (
            <ThemedText tone="muted">Nothing measured here yet.</ThemedText>
          ) : null}

          {searching ? (
            <>
              <View style={styles.sectionHeading}>
                <ThemedText accessibilityRole="header" type="heading">
                  Not measured yet
                </ThemedText>
                <ThemedText tone="muted" style={styles.attribution}>
                  © OpenStreetMap
                </ThemedText>
              </View>

              {error ? (
                <ThemedText tone="danger" style={styles.small}>
                  {error}
                </ThemedText>
              ) : null}

              {discovered.map((place) => (
                <Pressable
                  key={place.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Add the first measurement for ${place.name}`}
                  onPress={() =>
                    router.push({
                      pathname: '/measure',
                      params: {
                        venue: place.name,
                        venueId: placeVenueId(place),
                        newVenue: JSON.stringify(newVenueFrom(place)),
                      },
                    })
                  }>
                  <Card style={styles.result}>
                    <View style={[styles.resultIcon, { backgroundColor: muted + '15' }]}>
                      <Ionicons name="add-circle-outline" size={22} color={muted} />
                    </View>
                    <View style={styles.resultCopy}>
                      <ThemedText type="heading">{place.name}</ThemedText>
                      <ThemedText tone="muted" numberOfLines={1}>
                        {place.category ? `${place.category} · ` : ''}
                        {place.address}
                      </ThemedText>
                      <View style={styles.tags}>
                        <Pill label="No measurements" tone="muted" />
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color={muted} />
                  </Card>
                </Pressable>
              ))}

              {!loading && !error && !discovered.length ? (
                <ThemedText tone="muted" style={styles.small}>
                  No other places found near here.
                </ThemedText>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, padding: Space.lg, gap: Space.md },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  search: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.md,
    gap: Space.sm,
  },
  // Fills the bar's height, so the whole bar takes a tap.
  input: { flex: 1, alignSelf: 'stretch', fontSize: 16 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  list: { gap: Space.md, paddingBottom: Space.xl },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Space.sm,
    marginTop: Space.sm,
  },
  attribution: { fontSize: 12 },
  result: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCopy: { flex: 1, gap: 3 },
  tags: { flexDirection: 'row', gap: 6, marginTop: 3, flexWrap: 'wrap' },
  small: { fontSize: 13 },
  empty: { alignItems: 'center', gap: Space.sm, paddingVertical: 70 },
});

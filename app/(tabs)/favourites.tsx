import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, Pill } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useSaved } from '@/lib/saved';
import { useReadingsByVenue } from '@/lib/measurements';
import { entranceLabel, entranceNames, isVerified, useVenues } from '@/lib/venues';

export default function Favourites() {
  const venues = useVenues();
  const byVenue = useReadingsByVenue();
  const saved = useSaved();
  const primary = useThemeColor({}, 'primary');
  const muted = useThemeColor({}, 'muted');
  const kept = venues.filter((venue) => saved.includes(venue.id));

  return (
    <Screen title="Saved venues" summary="Quick access to places you want to visit">
      {kept.length ? null : (
        <Card style={styles.empty}>
          <Ionicons name="heart-outline" size={26} color={muted} />
          <ThemedText tone="muted" style={styles.emptyText}>
            Nothing saved yet. Tap the heart on a venue to keep it here.
          </ThemedText>
        </Card>
      )}
      {kept.map((venue) => (
        <Pressable
          key={venue.id}
          accessibilityRole="button"
          accessibilityHint="Opens the venue's entrances and readings"
          onPress={() => router.push({ pathname: '/venue/[id]', params: { id: venue.id } })}>
          <Card style={styles.card}>
            <View style={[styles.icon, { backgroundColor: primary + '15' }]}>
              <Ionicons name="business-outline" size={22} color={primary} />
            </View>
            <View style={styles.copy}>
              <ThemedText type="heading">{venue.name}</ThemedText>
              <ThemedText tone="muted">{venue.address}</ThemedText>
              <View style={styles.tags}>
                <Pill
                  label={entranceLabel(entranceNames(venue, byVenue.get(venue.id) ?? []).length)}
                  icon="enter-outline"
                />
                {isVerified(venue, byVenue.get(venue.id)) ? (
                  <Pill label="Verified data" icon="checkmark-circle" tone="success" />
                ) : null}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={22} color={primary} />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  emptyText: { flex: 1, fontSize: 14 },
});

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppButton, Card, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useDistance } from '@/hooks/use-user-location';
import { useThemeColor } from '@/hooks/use-theme-color';
import { rampVerdict } from '@/lib/standards';
import { type Measurement, useReadingsByVenue } from '@/lib/measurements';
import { entranceNames, isVerified } from '@/lib/venues';
import type { Venue } from '@/types';

/**
 * The headline numbers, taken across all of a venue's entrances and the
 * readings visitors have added: the widest doorway, since that is the way in
 * a wheelchair user would choose, and the seeded ramp or else the latest one
 * a visitor measured.
 */
function summarise(venue: Venue, readings: Measurement[]) {
  const widths = [
    ...venue.entrances.map((entrance) => entrance.doorwayWidthCm),
    ...readings.map((reading) => reading.doorwayWidthCm),
  ].filter((width): width is number => width !== undefined);
  const ramp =
    venue.entrances.find((entrance) => entrance.rampRatio)?.rampRatio ??
    readings.find((reading) => reading.rampRatio)?.rampRatio;

  return {
    doorway: widths.length ? `${Math.max(...widths)} cm` : '—',
    ramp: ramp ?? '—',
    entrances: String(entranceNames(venue, readings).length),
  };
}

/**
 * The card under the map.
 *
 * Shows nothing about a venue until one is picked: the map opens on the whole
 * area, so naming a venue before the user taps one would claim a relevance we
 * have not established.
 */
export function VenuePreview({ venue }: { venue?: Venue }) {
  const distanceTo = useDistance();
  const border = useThemeColor({}, 'border');
  const muted = useThemeColor({}, 'muted');
  const danger = useThemeColor({}, 'danger');
  const byVenue = useReadingsByVenue();

  if (!venue) {
    return (
      <Card style={styles.hint}>
        <Ionicons name="hand-left-outline" size={22} color={muted} />
        <ThemedText tone="muted" style={styles.hintText}>
          Tap a pin to see what has been measured there, or search for a place that is not on the
          map yet.
        </ThemedText>
      </Card>
    );
  }

  const readings = byVenue.get(venue.id) ?? [];
  const measured = entranceNames(venue, readings).length > 0;
  const { doorway, ramp, entrances } = summarise(venue, readings);
  // Marked with an icon as well as colour, so it does not rest on telling red
  // from green.
  const tooSteep = rampVerdict(ramp)?.ok === false;

  return (
    <Card style={styles.preview}>
      <View style={styles.previewTop}>
        <View style={styles.previewCopy}>
          <ThemedText type="heading">{venue.name}</ThemedText>
          <ThemedText tone="muted">
            {[distanceTo(venue.coordinate), venue.category].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
        {isVerified(venue, readings) ? (
          <Pill label="Verified" icon="checkmark-circle" tone="success" />
        ) : (
          <Pill label={measured ? 'Needs confirming' : 'No data yet'} tone="muted" />
        )}
      </View>

      {measured ? (
        <>
          <View style={styles.metrics}>
            <View>
              <ThemedText tone="muted" style={styles.metricLabel}>
                Doorway
              </ThemedText>
              <ThemedText style={styles.metricValue}>{doorway}</ThemedText>
            </View>
            <View style={[styles.metricDivider, { backgroundColor: border }]} />
            <View>
              <ThemedText tone="muted" style={styles.metricLabel}>
                Ramp
              </ThemedText>
              <View style={styles.metricRow}>
                {tooSteep ? <Ionicons name="alert-circle" size={16} color={danger} /> : null}
                <ThemedText
                  accessibilityLabel={
                    tooSteep ? `${ramp}, too steep for most wheelchairs` : undefined
                  }
                  style={[styles.metricValue, tooSteep && { color: danger }]}>
                  {ramp}
                </ThemedText>
              </View>
            </View>
            <View style={[styles.metricDivider, { backgroundColor: border }]} />
            <View>
              <ThemedText tone="muted" style={styles.metricLabel}>
                Entrances
              </ThemedText>
              <ThemedText style={styles.metricValue}>{entrances}</ThemedText>
            </View>
          </View>
          <AppButton
            label="View venue details"
            variant="secondary"
            onPress={() => router.push({ pathname: '/venue/[id]', params: { id: venue.id } })}
          />
        </>
      ) : (
        <>
          <ThemedText tone="muted" style={styles.empty}>
            Nobody has measured this entrance yet. Be the first.
          </ThemedText>
          <AppButton
            label="Add the first measurement"
            icon="add-circle-outline"
            onPress={() =>
              router.push({
                pathname: '/measure',
                params: { venue: venue.name, venueId: venue.id },
              })
            }
          />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  hintText: { flex: 1 },
  preview: { gap: Space.md },
  previewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Space.sm,
  },
  previewCopy: { flex: 1, gap: 2 },
  metrics: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  metricLabel: { fontSize: 12 },
  metricValue: { fontSize: 17, fontWeight: '700' },
  metricRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metricDivider: { width: 1, height: 32 },
  empty: { fontSize: 14 },
});

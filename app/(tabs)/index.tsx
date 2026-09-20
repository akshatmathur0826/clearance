import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { AppButton, Card, Pill } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { VENUES } from '@/constants/demo-data';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function Explore() {
  const primary = useThemeColor({}, 'primary');
  const muted = useThemeColor({}, 'muted');
  const border = useThemeColor({}, 'border');

  return (
    <Screen
      title="Explore nearby"
      summary="Measured accessibility details near Newtown"
      scroll={false}>
      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Search venues"
        onPress={() => router.push('/search')}
        style={[styles.search, { borderColor: border }]}>
        <Ionicons name="search" size={20} color={muted} />
        <ThemedText tone="muted">Search venues or suburbs</ThemedText>
      </Pressable>

      {/* Temporary map view until the Google Maps work is merged. */}
      <View style={[styles.map, { borderColor: border }]}>
        <View style={styles.streetOne} />
        <View style={styles.streetTwo} />
        <ThemedText tone="muted" style={styles.mapLabel}>
          KING ST
        </ThemedText>
        {VENUES.map((venue, index) => (
          <Pressable
            key={venue.id}
            accessibilityRole="button"
            accessibilityLabel={`Open ${venue.name}`}
            onPress={() => router.push({ pathname: '/venue/[id]', params: { id: venue.id } })}
            style={[
              styles.pin,
              index === 0 ? styles.pinOne : index === 1 ? styles.pinTwo : styles.pinThree,
              { backgroundColor: primary },
            ]}>
            <Ionicons
              name={
                venue.category === 'Restaurant'
                  ? 'restaurant'
                  : venue.category === 'Cafe'
                    ? 'cafe'
                    : 'library'
              }
              size={17}
              color="white"
            />
          </Pressable>
        ))}
        <View style={styles.you}>
          <View style={styles.youDot} />
        </View>
        <View style={styles.mapBadge}>
          <Ionicons name="navigate" size={14} color={primary} />
          <ThemedText style={styles.mapBadgeText}>Newtown</ThemedText>
        </View>
      </View>

      <Card style={styles.preview}>
        <View style={styles.previewTop}>
          <View style={styles.previewCopy}>
            <ThemedText type="heading">{VENUES[0].name}</ThemedText>
            <ThemedText tone="muted">
              {VENUES[0].distance} · {VENUES[0].category}
            </ThemedText>
          </View>
          <Pill label="Verified" icon="checkmark-circle" tone="success" />
        </View>
        <View style={styles.metrics}>
          <View>
            <ThemedText tone="muted" style={styles.metricLabel}>
              Doorway
            </ThemedText>
            <ThemedText style={styles.metricValue}>91 cm</ThemedText>
          </View>
          <View style={[styles.metricDivider, { backgroundColor: border }]} />
          <View>
            <ThemedText tone="muted" style={styles.metricLabel}>
              Ramp
            </ThemedText>
            <ThemedText style={styles.metricValue}>1:15</ThemedText>
          </View>
          <View style={[styles.metricDivider, { backgroundColor: border }]} />
          <View>
            <ThemedText tone="muted" style={styles.metricLabel}>
              Entrances
            </ThemedText>
            <ThemedText style={styles.metricValue}>2</ThemedText>
          </View>
        </View>
        <AppButton
          label="View venue details"
          variant="secondary"
          onPress={() => router.push('/venue/king-st-thai')}
        />
      </Card>

      <AppButton
        label="Add a measurement"
        icon="add-circle-outline"
        onPress={() => router.push('/measure')}
      />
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
  map: {
    flex: 1,
    minHeight: 260,
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: '#EAF0E8',
    overflow: 'hidden',
  },
  streetOne: {
    position: 'absolute',
    width: '130%',
    height: 46,
    backgroundColor: '#FFFFFF',
    top: '42%',
    left: '-10%',
    transform: [{ rotate: '-8deg' }],
  },
  streetTwo: {
    position: 'absolute',
    width: 38,
    height: '130%',
    backgroundColor: '#FFFFFF',
    top: '-10%',
    left: '68%',
    transform: [{ rotate: '14deg' }],
  },
  mapLabel: {
    position: 'absolute',
    top: '46%',
    left: '34%',
    fontSize: 10,
    letterSpacing: 2,
    transform: [{ rotate: '-8deg' }],
  },
  pin: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  pinOne: { top: '28%', left: '30%' },
  pinTwo: { top: '58%', right: '18%' },
  pinThree: { top: '20%', right: '20%' },
  you: {
    position: 'absolute',
    bottom: '22%',
    left: '45%',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4E9FF5AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  youDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#1773D1',
    borderWidth: 2,
    borderColor: 'white',
  },
  mapBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
  },
  mapBadgeText: { fontSize: 12, fontWeight: '700', color: '#17211E' },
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
  metricDivider: { width: 1, height: 32 },
});

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Card, Pill } from '@/components/ui';
import { categoryIcon } from '@/constants/venues';
import { Space } from '@/constants/theme';
import { useDistance } from '@/hooks/use-user-location';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useMeasurements, venueKeyFor } from '@/lib/measurements';
import { toggleSaved, useSaved } from '@/lib/saved';
import { confirmationsFor, isVerified, useVenue } from '@/lib/venues';
import { rampVerdict } from '@/lib/standards';

export default function VenueDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const venue = useVenue(id);
  const contributed = useMeasurements(venue ? venueKeyFor(venue.name, venue.id) : '');
  const saved = useSaved().includes(id ?? '');
  const distanceTo = useDistance();
  const primary = useThemeColor({}, 'primary');
  const border = useThemeColor({}, 'border');
  const danger = useThemeColor({}, 'danger');
  const success = useThemeColor({}, 'success');

  if (!venue) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <TopBar title="Venue details" />
          <Card style={styles.emptyCard}>
            <Ionicons name="help-circle-outline" size={26} color={primary} />
            <ThemedText tone="muted" style={styles.emptyText}>
              This venue is not on the map. It may have been removed, or the link is out of date.
            </ThemedText>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar
          title="Venue details"
          action={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove from saved' : 'Save venue'}
              onPress={() => void toggleSaved(venue.id)}>
              <Ionicons name={saved ? 'heart' : 'heart-outline'} size={25} color={primary} />
            </Pressable>
          }
        />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={[styles.venueIcon, { backgroundColor: primary + '15' }]}>
              <Ionicons name={categoryIcon(venue.category)} size={30} color={primary} />
            </View>
            <View style={styles.heroCopy}>
              <ThemedText type="title">{venue.name}</ThemedText>
              <ThemedText tone="muted">
                {[venue.category, distanceTo(venue.coordinate)].filter(Boolean).join(' · ')}
              </ThemedText>
              <ThemedText tone="muted">{venue.address}</ThemedText>
            </View>
          </View>
          <View style={[styles.notice, { backgroundColor: primary + '15' }]}>
            <Ionicons name="information-circle-outline" size={20} color={primary} />
            <ThemedText style={styles.noticeText}>
              Measurements describe each entrance separately so you can choose the route that suits
              you.
            </ThemedText>
          </View>
          <View style={styles.sectionHeading}>
            <View>
              <ThemedText type="heading">Entrances</ThemedText>
              <ThemedText tone="muted" style={styles.small}>
                {venue.entrances.length + contributed.length
                  ? `${venue.entrances.length + contributed.length} recorded at this venue`
                  : 'Nothing recorded at this venue yet'}
              </ThemedText>
            </View>
            {isVerified(venue) ? (
              <Pill label="Community verified" icon="checkmark-circle" tone="success" />
            ) : null}
          </View>
          {!venue.entrances.length && !contributed.length ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="clipboard-outline" size={26} color={primary} />
              <ThemedText tone="muted" style={styles.emptyText}>
                No entrance has been measured here. Adding one helps the next person decide whether
                the trip is worth making.
              </ThemedText>
            </Card>
          ) : null}
          {venue.entrances.map((entrance) => (
            <Card key={entrance.id}>
              <View style={styles.cardTop}>
                <View style={styles.cardTitle}>
                  <View style={[styles.smallIcon, { backgroundColor: primary + '15' }]}>
                    <Ionicons name="enter-outline" size={20} color={primary} />
                  </View>
                  <View>
                    <ThemedText type="heading">{entrance.name}</ThemedText>
                    <ThemedText tone="muted" style={styles.small}>
                      {entrance.location}
                    </ThemedText>
                  </View>
                </View>
                <Pill
                  label={`${confirmationsFor(entrance, contributed)} confirmed`}
                  icon="people-outline"
                  tone="success"
                />
              </View>
              {(() => {
                const verdict = entrance.rampRatio ? rampVerdict(entrance.rampRatio) : null;
                if (!verdict) return null;
                const tone = verdict.ok ? success : danger;
                return (
                  <View style={[styles.banner, { backgroundColor: tone + '15' }]}>
                    <Ionicons
                      name={verdict.ok ? 'checkmark-circle' : 'alert-circle'}
                      size={20}
                      color={tone}
                    />
                    <View style={styles.bannerCopy}>
                      <ThemedText style={[styles.bannerTitle, { color: tone }]}>
                        {verdict.summary}
                      </ThemedText>
                      <ThemedText tone="muted" style={styles.small}>
                        {verdict.detail}
                      </ThemedText>
                    </View>
                  </View>
                );
              })()}
              <View style={styles.measurements}>
                {entrance.doorwayWidthCm ? (
                  <View style={styles.measurement}>
                    <Ionicons name="resize-outline" size={20} color={primary} />
                    <View>
                      <ThemedText tone="muted" style={styles.small}>
                        Doorway width
                      </ThemedText>
                      <ThemedText style={styles.value}>{entrance.doorwayWidthCm} cm</ThemedText>
                    </View>
                  </View>
                ) : null}
                {entrance.rampRatio ? (
                  <View style={styles.measurement}>
                    <Ionicons name="trending-up-outline" size={20} color={primary} />
                    <View>
                      <ThemedText tone="muted" style={styles.small}>
                        Ramp gradient
                      </ThemedText>
                      <ThemedText style={styles.value}>{entrance.rampRatio}</ThemedText>
                    </View>
                  </View>
                ) : null}
              </View>
            </Card>
          ))}
          {contributed.map((reading) => {
            const verdict = reading.rampRatio ? rampVerdict(reading.rampRatio) : null;
            const tone = verdict ? (verdict.ok ? success : danger) : primary;
            return (
              <Card key={reading.id}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTitle}>
                    <View style={[styles.smallIcon, { backgroundColor: primary + '15' }]}>
                      <Ionicons name="enter-outline" size={20} color={primary} />
                    </View>
                    <View>
                      <ThemedText type="heading">{reading.entranceName}</ThemedText>
                      <ThemedText tone="muted" style={styles.small}>
                        {reading.notes ?? 'Added from a measurement'}
                      </ThemedText>
                    </View>
                  </View>
                  <Pill
                    label={
                      reading.pending
                        ? 'On this phone'
                        : new Date(reading.createdAt).toLocaleDateString('en-AU', {
                            day: 'numeric',
                            month: 'short',
                          })
                    }
                    icon={reading.pending ? 'cloud-offline-outline' : 'calendar-outline'}
                  />
                </View>
                <View style={styles.measurements}>
                  <View style={styles.measurement}>
                    <Ionicons
                      name={reading.kind === 'ramp' ? 'trending-up-outline' : 'resize-outline'}
                      size={20}
                      color={tone}
                    />
                    <View>
                      <ThemedText tone="muted" style={styles.small}>
                        {reading.kind === 'ramp' ? 'Ramp gradient' : 'Doorway width'}
                      </ThemedText>
                      <ThemedText style={styles.value}>
                        {reading.rampRatio ?? `${reading.doorwayWidthCm} cm`}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                {verdict ? (
                  <ThemedText style={{ color: tone }}>{verdict.summary}</ThemedText>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>
        <View style={[styles.footer, { borderTopColor: border }]}>
          <AppButton
            label="Add entrance or measurement"
            icon="add-circle-outline"
            onPress={() =>
              router.push({
                pathname: '/measure',
                params: { venue: venue.name, venueId: venue.id },
              })
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Space.lg },
  content: { gap: Space.md, paddingVertical: Space.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  venueIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: { flex: 1, gap: 3 },
  notice: {
    flexDirection: 'row',
    gap: Space.sm,
    padding: 12,
    borderRadius: 12,
  },
  // Line height matches the 20px icon beside it, so the first line centres on
  // the icon and a wrapped second line leaves the icon where it was.
  noticeText: { flex: 1, fontSize: 13, lineHeight: 20 },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: Space.sm,
  },
  small: { fontSize: 12 },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Space.sm,
  },
  cardTitle: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, flex: 1 },
  smallIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.xs,
    padding: Space.sm,
    borderRadius: 12,
  },
  bannerCopy: { flex: 1 },
  bannerTitle: { lineHeight: 20 },
  measurements: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.lg, marginTop: Space.xs },
  measurement: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, minWidth: '40%' },
  value: { fontSize: 17, fontWeight: '800' },
  emptyCard: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  emptyText: { flex: 1, fontSize: 14 },
  footer: { borderTopWidth: 1, paddingVertical: Space.md },
});

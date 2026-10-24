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
import { type Measurement, useMeasurements } from '@/lib/measurements';
import { toggleSaved, useSaved } from '@/lib/saved';
import { confirmationsOf, isVerified, nameKey, useVenue } from '@/lib/venues';
import { doorwayFit, liftVerdict, rampVerdict } from '@/lib/standards';
import { useChairWidth } from '@/lib/chair-width';

const shortDate = (time: number) =>
  new Date(time).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

/** Visitors' readings for one entrance. A failing ramp is named as well as coloured. */
function Readings({
  readings,
  chairWidth,
}: {
  readings: Measurement[];
  chairWidth: number | null;
}) {
  const primary = useThemeColor({}, 'primary');
  const danger = useThemeColor({}, 'danger');
  if (!readings.length) return null;

  return (
    <View style={styles.readings}>
      {readings.map((reading) => {
        const tooSteep = reading.rampRatio ? rampVerdict(reading.rampRatio)?.ok === false : false;
        const fit =
          reading.kind === 'doorway' ? doorwayFit(reading.doorwayWidthCm, chairWidth) : 'unknown';
        const value = reading.rampRatio ?? `${reading.doorwayWidthCm} cm`;
        const meta = [
          reading.kind === 'ramp' ? 'Ramp' : 'Doorway',
          tooSteep ? 'too steep' : null,
          fit === 'fits' ? 'fits your chair' : null,
          fit === 'too-narrow' ? 'too narrow for your chair' : null,
          reading.pending ? 'on this phone' : shortDate(reading.createdAt),
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <View key={reading.id}>
            <View
              style={styles.reading}
              accessible
              accessibilityLabel={`${value}, ${meta.replaceAll(' · ', ', ')}`}>
              <Ionicons
                name={reading.kind === 'ramp' ? 'trending-up-outline' : 'resize-outline'}
                size={18}
                color={tooSteep ? danger : primary}
              />
              <ThemedText style={[styles.readingValue, tooSteep ? { color: danger } : null]}>
                {value}
              </ThemedText>
              <ThemedText tone="muted" style={styles.small}>
                {meta}
              </ThemedText>
            </View>

            {reading.notes ? (
              <ThemedText tone="muted" style={[styles.small, styles.readingNote]}>
                {reading.notes}
              </ThemedText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Whether this chair fits through the doorway, judged on width alone. */
function FitBanner({
  doorwayWidthCm,
  chairWidth,
}: {
  doorwayWidthCm: number;
  chairWidth: number | null;
}) {
  const primary = useThemeColor({}, 'primary');
  const danger = useThemeColor({}, 'danger');
  const fit = doorwayFit(doorwayWidthCm, chairWidth);
  const tone = fit === 'too-narrow' ? danger : primary;
  const title =
    fit === 'unknown'
      ? 'Set your chair width in Settings to check the fit'
      : fit === 'fits'
        ? 'Fits your chair (width only)'
        : 'Too narrow for your chair';
  const detail = `Doorway ${doorwayWidthCm} cm${chairWidth == null ? '' : ` · Chair ${chairWidth} cm`}`;
  return (
    <View
      style={[styles.banner, { backgroundColor: tone + '15' }]}
      accessible
      accessibilityLabel={`${title}. ${detail.replace(' · ', ', ')}`}>
      <Ionicons
        name={fit === 'too-narrow' ? 'alert-circle' : 'resize-outline'}
        size={20}
        color={tone}
      />
      <View style={styles.bannerCopy}>
        <ThemedText style={[styles.bannerTitle, fit === 'too-narrow' ? { color: danger } : null]}>
          {title}
        </ThemedText>
        <ThemedText tone="muted" style={styles.small}>
          {detail}
        </ThemedText>
      </View>
    </View>
  );
}

/**
 * Whether upper floors can be reached. A study participant pointed out that
 * getting through the door does not guarantee it. The newest report is the
 * headline; earlier ones are listed beneath, and a disagreement is said in words.
 */
function LiftSection({ reports, onRecord }: { reports: Measurement[]; onRecord: () => void }) {
  const primary = useThemeColor({}, 'primary');
  const danger = useThemeColor({}, 'danger');
  const success = useThemeColor({}, 'success');
  const latest = reports.find((report) => report.liftStatus);

  if (!latest?.liftStatus) {
    return (
      <Card>
        <View style={styles.emptyCard}>
          <Ionicons name="swap-vertical-outline" size={26} color={primary} />
          <ThemedText tone="muted" style={styles.emptyText}>
            No one has said whether the upper floors here can be reached without stairs.
          </ThemedText>
        </View>
        <AppButton label="Report the lift" icon="add-outline" variant="ghost" onPress={onRecord} />
      </Card>
    );
  }

  const verdict = liftVerdict(latest.liftStatus, latest.liftSize);
  const tone = verdict.ok === null ? primary : verdict.ok ? success : danger;
  const agrees = (report: Measurement) =>
    report.liftStatus === latest.liftStatus &&
    (latest.liftStatus !== 'available' || report.liftSize === latest.liftSize);
  const disagreeing = reports.filter((report) => !agrees(report)).length;

  return (
    <Card>
      <View
        style={[styles.banner, { backgroundColor: tone + '15' }]}
        accessible
        accessibilityLabel={`${verdict.summary}. ${verdict.detail.replaceAll(' · ', ', ')}`}>
        <Ionicons
          name={
            verdict.ok === null ? 'help-circle' : verdict.ok ? 'checkmark-circle' : 'alert-circle'
          }
          size={20}
          color={tone}
        />
        <View style={styles.bannerCopy}>
          <ThemedText style={[styles.bannerTitle, { color: tone }]}>{verdict.summary}</ThemedText>
          <ThemedText tone="muted" style={styles.small}>
            {verdict.detail}
          </ThemedText>
        </View>
      </View>
      {disagreeing ? (
        <ThemedText tone="muted" style={styles.small}>
          {`${disagreeing} earlier report${disagreeing === 1 ? ' says' : 's say'} otherwise. Things may have changed; check the notes below.`}
        </ThemedText>
      ) : null}
      <View style={styles.readings}>
        {reports.map((report) =>
          report.liftStatus ? (
            <View key={report.id}>
              <View
                style={styles.reading}
                accessible
                accessibilityLabel={`${liftVerdict(report.liftStatus, report.liftSize).summary}, ${report.pending ? 'on this phone' : shortDate(report.createdAt)}`}>
                <Ionicons name="swap-vertical-outline" size={18} color={primary} />
                <ThemedText style={styles.readingValue}>
                  {liftVerdict(report.liftStatus, report.liftSize).summary}
                </ThemedText>
                <ThemedText tone="muted" style={styles.small}>
                  {report.pending ? 'on this phone' : shortDate(report.createdAt)}
                </ThemedText>
              </View>
              {report.notes ? (
                <ThemedText tone="muted" style={[styles.small, styles.readingNote]}>
                  {report.notes}
                </ThemedText>
              ) : null}
            </View>
          ) : null,
        )}
      </View>
    </Card>
  );
}

export default function VenueDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const venue = useVenue(id);
  const contributed = useMeasurements(venue?.id ?? '');
  const saved = useSaved().includes(id ?? '');
  const distanceTo = useDistance();
  const chairWidth = useChairWidth();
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

  // Lift reports describe the whole venue and get their own section.
  const lifts = contributed.filter((reading) => reading.kind === 'lift');
  const atEntrances = contributed.filter((reading) => reading.kind !== 'lift');
  // One card per entrance: readings join the seeded entrance of the same name,
  // and the rest are grouped by name.
  const readingsFor = (name: string) =>
    atEntrances.filter((reading) => nameKey(reading.entranceName) === nameKey(name));
  const seeded = new Set(venue.entrances.map((entrance) => nameKey(entrance.name)));
  const added: string[] = [];
  for (const reading of atEntrances) {
    const key = nameKey(reading.entranceName);
    if (!seeded.has(key) && !added.some((name) => nameKey(name) === key)) {
      added.push(reading.entranceName);
    }
  }
  const entranceCount = venue.entrances.length + added.length;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar
          title="Venue details"
          action={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? 'Remove from saved' : 'Save venue'}
              onPress={() => void toggleSaved(venue.id)}
              hitSlop={4}
              style={styles.headerButton}>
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
              <ThemedText accessibilityRole="header" type="title">
                {venue.name}
              </ThemedText>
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
              <ThemedText accessibilityRole="header" type="heading">
                Entrances
              </ThemedText>
              <ThemedText tone="muted" style={styles.small}>
                {entranceCount
                  ? `${entranceCount} entrance${entranceCount === 1 ? '' : 's'} recorded`
                  : 'Nothing recorded at this venue yet'}
              </ThemedText>
            </View>
            {isVerified(venue, contributed) ? (
              <Pill label="Community verified" icon="checkmark-circle" tone="success" />
            ) : null}
          </View>
          {!entranceCount ? (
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
                  <View style={styles.cardCopy}>
                    <ThemedText accessibilityRole="header" type="heading">
                      {entrance.name}
                    </ThemedText>
                    <ThemedText tone="muted" style={styles.small}>
                      {entrance.location}
                    </ThemedText>
                  </View>
                </View>
                <Pill
                  label={`${confirmationsOf(venue, entrance.name, contributed)} confirmed`}
                  icon="people-outline"
                  tone="success"
                />
              </View>
              {(() => {
                const verdict = entrance.rampRatio ? rampVerdict(entrance.rampRatio) : null;
                if (!verdict) return null;
                const tone = verdict.ok ? success : danger;
                return (
                  <View
                    style={[styles.banner, { backgroundColor: tone + '15' }]}
                    accessible
                    accessibilityLabel={`${verdict.summary}. ${verdict.detail.replaceAll(' · ', ', ')}`}>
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
              {entrance.doorwayWidthCm ? (
                <FitBanner doorwayWidthCm={entrance.doorwayWidthCm} chairWidth={chairWidth} />
              ) : null}
              <View style={styles.measurements}>
                {entrance.doorwayWidthCm ? (
                  <View
                    style={styles.measurement}
                    accessible
                    accessibilityLabel={`Doorway width ${entrance.doorwayWidthCm} cm`}>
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
                  <View
                    style={styles.measurement}
                    accessible
                    accessibilityLabel={`Ramp gradient ${entrance.rampRatio}`}>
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
              <Readings readings={readingsFor(entrance.name)} chairWidth={chairWidth} />
            </Card>
          ))}
          {added.map((name) => {
            const readings = readingsFor(name);
            return (
              <Card key={nameKey(name)}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTitle}>
                    <View style={[styles.smallIcon, { backgroundColor: primary + '15' }]}>
                      <Ionicons name="enter-outline" size={20} color={primary} />
                    </View>
                    <View style={styles.cardCopy}>
                      <ThemedText accessibilityRole="header" type="heading">
                        {name}
                      </ThemedText>
                      <ThemedText tone="muted" style={styles.small}>
                        Added by visitors
                      </ThemedText>
                    </View>
                  </View>
                  <Pill
                    label={`${readings.length} confirmed`}
                    icon="people-outline"
                    tone="success"
                  />
                </View>
                <Readings readings={readings} chairWidth={chairWidth} />
              </Card>
            );
          })}
          <View style={styles.sectionHeading}>
            <View>
              <ThemedText accessibilityRole="header" type="heading">
                Lift
              </ThemedText>
              <ThemedText tone="muted" style={styles.small}>
                {lifts.length
                  ? `${lifts.length} report${lifts.length === 1 ? '' : 's'} from visitors`
                  : 'Not recorded yet'}
              </ThemedText>
            </View>
          </View>
          <LiftSection
            reports={lifts}
            onRecord={() =>
              router.push({
                pathname: '/measure/lift',
                params: { venue: venue.name, venueId: venue.id },
              })
            }
          />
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
  readings: { gap: Space.xs, marginTop: Space.xs },
  reading: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  readingValue: { fontSize: 16, fontWeight: '700' },
  // Under the value: past the 18px icon and its gap.
  readingNote: { marginLeft: 18 + Space.sm },
  cardCopy: { flex: 1 },
  // A 44px touch target, nudged so the icon keeps its place at the edge.
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
  },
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
  // Matches the 20px icon, so the first line centres on it.
  noticeText: { flex: 1, fontSize: 13, lineHeight: 20 },
  // Both rows wrap, so on a narrow phone the badge drops below rather than
  // squeezing the title.
  sectionHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: Space.sm,
  },
  small: { fontSize: 12 },
  cardTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Space.sm,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 170,
  },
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

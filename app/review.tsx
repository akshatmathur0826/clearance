import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Card, Field, Pill } from '@/components/ui';
import { distanceBetween, formatDistance } from '@/constants/map';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useUserLocation } from '@/hooks/use-user-location';
import { addMeasurement, venueKeyFor } from '@/lib/measurements';
import { rampVerdict } from '@/lib/standards';
import { useVenue } from '@/lib/venues';

/**
 * How far from a venue's pin a reading can be taken before the screen asks
 * whether it is the right place. Pins are placed at street level and a phone
 * fix wanders, so a few doors' leeway either way.
 */
const NEAR_VENUE_M = 200;

export default function ReviewMeasurement() {
  const params = useLocalSearchParams<{
    venue?: string;
    venueId?: string;
    kind?: string;
    value?: string;
  }>();
  // No stand-ins. Opened without a venue (the measurement guide in Settings
  // gets here that way) the reading has nowhere to go, so it cannot be saved;
  // opened without a reading there is nothing to review.
  const venue = params.venue ?? '';
  const kind = params.kind ?? '';
  const value = params.value ?? '';
  // Both start empty. Readings count as confirmations of an entrance by its
  // name, so a prefilled name would credit every unedited reading to an
  // entrance that may not exist at this venue.
  const [entrance, setEntrance] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const location = useUserLocation();
  const place = useVenue(params.venueId);
  const away =
    location.coordinate && place ? distanceBetween(location.coordinate, place.coordinate) : null;
  const farAway = away !== null && away > NEAR_VENUE_M;
  const gps = location.accuracy ? `GPS accurate to about ${Math.round(location.accuracy)} m` : null;
  const primary = useThemeColor({}, 'primary');
  const danger = useThemeColor({}, 'danger');
  const success = useThemeColor({}, 'success');
  const verdict = kind.includes('Ramp') ? rampVerdict(value) : null;

  async function save() {
    setSaving(true);
    try {
      const isRamp = kind.includes('Ramp');
      const destination = await addMeasurement({
        venueKey: venueKeyFor(venue, params.venueId),
        venueName: venue,
        entranceName: entrance.trim() || 'Unnamed entrance',
        notes: notes.trim() || undefined,
        kind: isRamp ? 'ramp' : 'doorway',
        rampRatio: isRamp ? value.split(' ')[0] : undefined,
        degrees: isRamp ? Number(/\(([\d.]+)°\)/.exec(value)?.[1]) || undefined : undefined,
        doorwayWidthCm: isRamp ? undefined : Number.parseInt(value, 10) || undefined,
        coordinate: location.coordinate,
        accuracyM: location.accuracy === undefined ? undefined : Math.round(location.accuracy),
      });
      Alert.alert(
        'Measurement saved',
        destination === 'shared'
          ? 'It is on the map for everyone now.'
          : 'It is saved on this phone. It will need to be shared from here later.',
        [{ text: 'Done', onPress: () => router.replace('/(tabs)') }],
      );
    } catch {
      Alert.alert('Could not save', 'The reading was not recorded. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (!kind || !value) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <TopBar title="Review measurement" />
          <Card>
            <ThemedText tone="muted">
              There is no reading to review. Measure a doorway or ramp first.
            </ThemedText>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* The form scrolls and the buttons sit outside it, so the keyboard can
          cover neither the field being typed in nor Save. */}
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.body}>
          <TopBar title="Review measurement" />
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.heading}>
              <ThemedText type="title">Check the details</ThemedText>
              <ThemedText tone="muted">
                You can edit the entrance information before saving.
              </ThemedText>
            </View>
            <Card style={styles.resultCard}>
              <View style={[styles.resultIcon, { backgroundColor: primary + '15' }]}>
                <Ionicons
                  name={kind.includes('Ramp') ? 'trending-up-outline' : 'resize-outline'}
                  size={27}
                  color={primary}
                />
              </View>
              <View style={styles.resultCopy}>
                <ThemedText tone="muted">{kind}</ThemedText>
                <ThemedText type="display">{value}</ThemedText>
                {verdict ? (
                  <View style={styles.verdict}>
                    <Ionicons
                      name={verdict.ok ? 'checkmark-circle' : 'alert-circle'}
                      size={20}
                      color={verdict.ok ? success : danger}
                    />
                    <View style={styles.verdictCopy}>
                      <ThemedText style={{ color: verdict.ok ? success : danger }}>
                        {verdict.summary}
                      </ThemedText>
                      <ThemedText tone="muted">{verdict.detail}</ThemedText>
                    </View>
                  </View>
                ) : (
                  <Pill label="New reading" icon="sparkles-outline" />
                )}
              </View>
            </Card>
            <Field
              label="Venue"
              value={venue}
              editable={false}
              placeholder="No venue"
              error={venue ? undefined : 'Start from a venue to save this reading.'}
            />
            <Field
              label="Entrance name"
              value={entrance}
              onChangeText={setEntrance}
              placeholder="e.g. Main entrance"
            />
            <Field
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Where is this entrance?"
              multiline
            />
            <View style={[styles.location, { backgroundColor: primary + '15' }]}>
              <Ionicons name="location-outline" size={21} color={farAway ? danger : primary} />
              <View style={styles.locationCopy}>
                <ThemedText style={styles.locationTitle}>
                  {location.coordinate
                    ? 'Location attached'
                    : location.ready
                      ? 'Location not attached'
                      : 'Finding your location…'}
                </ThemedText>
                <ThemedText tone="muted" style={styles.small}>
                  {/* The accuracy is how sure the phone is of its own position, not how
                      close it is to the venue, so the distance is stated separately. */}
                  {location.coordinate
                    ? farAway && away !== null
                      ? `You are ${formatDistance(away)} from ${venue}. Are you at the right place?`
                      : [away !== null ? `${formatDistance(away)} from ${venue}` : null, gps]
                          .filter(Boolean)
                          .join(' · ') || "From this phone's GPS"
                    : location.ready
                      ? 'This phone could not give a location, so the reading is saved without one.'
                      : 'The reading can be saved either way.'}
                </ThemedText>
              </View>
              {location.coordinate ? (
                <Ionicons
                  name={farAway ? 'alert-circle' : 'checkmark-circle'}
                  size={22}
                  color={farAway ? danger : primary}
                />
              ) : null}
            </View>
          </ScrollView>
          <View style={styles.actions}>
            <AppButton
              label="Discard"
              variant="secondary"
              style={styles.action}
              onPress={() => router.back()}
            />
            <AppButton
              label="Save reading"
              icon="cloud-upload-outline"
              loading={saving}
              disabled={!entrance.trim() || !venue}
              style={styles.action}
              onPress={save}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Space.lg, paddingBottom: Space.lg, gap: Space.md },
  heading: { gap: Space.xs },
  resultCard: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  resultIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verdict: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.xs },
  verdictCopy: { flex: 1 },
  resultCopy: { flex: 1, gap: 3 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.md,
    borderRadius: 14,
  },
  locationCopy: { flex: 1, gap: 2 },
  locationTitle: { fontWeight: '700' },
  small: { fontSize: 12 },
  scroll: { flex: 1 },
  form: { gap: Space.md, paddingBottom: Space.md },
  actions: { flexDirection: 'row', gap: Space.sm },
  action: { flex: 1 },
});

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Field } from '@/components/ui';
import { distanceBetween, formatDistance, NEAR_VENUE_M } from '@/constants/map';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useUserLocation } from '@/hooks/use-user-location';
import { addMeasurement, LIFT_ENTRANCE, type LiftSize, type LiftStatus } from '@/lib/measurements';
import { parseVenue, rememberVenue, useVenue } from '@/lib/venues';

type IconName = ComponentProps<typeof Ionicons>['name'];

const STATUSES: { value: LiftStatus; icon: IconName; title: string; description: string }[] = [
  {
    value: 'available',
    icon: 'swap-vertical-outline',
    title: 'There is a lift',
    description: 'Upper floors can be reached without stairs.',
  },
  {
    value: 'none',
    icon: 'close-circle-outline',
    title: 'No lift',
    description: 'There are upper floors, but only stairs reach them.',
  },
  {
    value: 'single-level',
    icon: 'remove-outline',
    title: 'Single level',
    description: 'Everything is on one floor.',
  },
];

const SIZES: { value: LiftSize; title: string; description: string }[] = [
  { value: 'wheelchair', title: 'Fits a wheelchair', description: 'Room for a chair to roll in.' },
  { value: 'small', title: 'Small', description: 'Fits a few people standing.' },
  { value: 'unsure', title: 'Not sure', description: 'You did not see inside.' },
];

/** One of a set of large choices. Selection is shown by a tick as well as colour. */
function Choice({
  title,
  description,
  icon,
  selected,
  onPress,
}: {
  title: string;
  description: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  const primary = useThemeColor({}, 'primary');
  const border = useThemeColor({}, 'border');
  const surface = useThemeColor({}, 'surface');
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.choice,
        {
          borderColor: selected ? primary : border,
          backgroundColor: selected ? primary + '15' : surface,
        },
      ]}>
      {icon ? <Ionicons name={icon} size={24} color={primary} /> : null}
      <View style={styles.choiceCopy}>
        <ThemedText style={[styles.choiceTitle, selected ? { color: primary } : null]}>
          {title}
        </ThemedText>
        <ThemedText tone="muted" style={styles.small}>
          {description}
        </ThemedText>
      </View>
      <Ionicons
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={selected ? primary : border}
      />
    </Pressable>
  );
}

/** Records whether a venue's upper floors can be reached. Saved directly: there is no entrance to name. */
export default function LiftReport() {
  const params = useLocalSearchParams<{ venue?: string; venueId?: string; newVenue?: string }>();
  const venue = params.venue ?? '';
  const venueId = params.venueId ?? '';
  const [status, setStatus] = useState<LiftStatus | null>(null);
  const [size, setSize] = useState<LiftSize | null>(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const location = useUserLocation();
  const known = useVenue(venueId);
  // A searched place that is not a venue yet; the first reading creates it.
  const pendingVenue = known ? undefined : parseVenue(params.newVenue);
  const target = known ?? pendingVenue;
  const away =
    location.coordinate && target ? distanceBetween(location.coordinate, target.coordinate) : null;
  const farAway = away !== null && away > NEAR_VENUE_M;
  const primary = useThemeColor({}, 'primary');
  const danger = useThemeColor({}, 'danger');
  const complete = status !== null && (status !== 'available' || size !== null);

  async function save() {
    if (!status) return;
    setSaving(true);
    try {
      const destination = await addMeasurement({
        venueKey: venueId,
        venueName: venue,
        entranceName: LIFT_ENTRANCE,
        notes: notes.trim() || undefined,
        kind: 'lift',
        liftStatus: status,
        liftSize: status === 'available' ? (size ?? undefined) : undefined,
        coordinate: location.coordinate,
        accuracyM: location.accuracy === undefined ? undefined : Math.round(location.accuracy),
        place: pendingVenue,
      });
      if (pendingVenue) {
        rememberVenue({ ...pendingVenue, id: venueId, entrances: [] });
      }
      Alert.alert(
        'Lift report saved',
        destination === 'shared'
          ? 'It is on the map for everyone now.'
          : 'It is saved on this phone and will upload on its own once you are back online.',
        [{ text: 'Done', onPress: () => router.replace('/(tabs)') }],
      );
    } catch {
      Alert.alert('Could not save', 'The report was not recorded. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* The buttons sit outside the scroll so the keyboard cannot cover them. */}
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.body}>
          <TopBar title="Lift" />
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.heading}>
              <ThemedText type="title">Can upper floors be reached?</ThemedText>
              <ThemedText tone="muted">
                {venue
                  ? `Getting through the door at ${venue} does not mean reaching every floor.`
                  : 'To save a report, start from a venue.'}
              </ThemedText>
            </View>
            <View accessibilityRole="radiogroup" style={styles.group}>
              {STATUSES.map((option) => (
                <Choice
                  key={option.value}
                  title={option.title}
                  description={option.description}
                  icon={option.icon}
                  selected={status === option.value}
                  onPress={() => setStatus(option.value)}
                />
              ))}
            </View>
            {status === 'available' ? (
              <View style={styles.group}>
                <ThemedText type="heading">How big is the lift?</ThemedText>
                <View accessibilityRole="radiogroup" style={styles.group}>
                  {SIZES.map((option) => (
                    <Choice
                      key={option.value}
                      title={option.title}
                      description={option.description}
                      selected={size === option.value}
                      onPress={() => setSize(option.value)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            <Field
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g. Key from reception, does not reach the mezzanine"
              multiline
            />
            {location.coordinate ? (
              <View style={[styles.location, { backgroundColor: primary + '15' }]}>
                <Ionicons
                  name={farAway ? 'alert-circle' : 'location-outline'}
                  size={20}
                  color={farAway ? danger : primary}
                />
                <ThemedText tone="muted" style={[styles.small, styles.locationText]}>
                  {farAway && away !== null
                    ? `You are ${formatDistance(away)} from ${venue}. Are you at the right place?`
                    : 'Location attached'}
                </ThemedText>
              </View>
            ) : null}
          </ScrollView>
          <View style={styles.actions}>
            <AppButton
              label="Discard"
              variant="secondary"
              style={styles.action}
              onPress={() => router.back()}
            />
            <AppButton
              label="Save report"
              icon="cloud-upload-outline"
              loading={saving}
              disabled={!complete || !venue || !venueId}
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
  scroll: { flex: 1 },
  form: { gap: Space.md, paddingBottom: Space.md },
  group: { gap: Space.sm },
  choice: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderWidth: 1,
    borderRadius: 14,
  },
  choiceCopy: { flex: 1, gap: 2 },
  choiceTitle: { fontWeight: '700' },
  small: { fontSize: 12 },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    padding: 12,
    borderRadius: 12,
  },
  locationText: { flex: 1 },
  actions: { flexDirection: 'row', gap: Space.sm },
  action: { flex: 1 },
});

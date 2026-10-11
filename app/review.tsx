import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Card, Field, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { addMeasurement, venueKeyFor } from '@/lib/measurements';
import { rampVerdict } from '@/lib/standards';

export default function ReviewMeasurement() {
  const params = useLocalSearchParams<{
    venue?: string;
    venueId?: string;
    kind?: string;
    value?: string;
  }>();
  const venue = params.venue ?? 'King Street Thai';
  const kind = params.kind ?? 'Doorway width';
  const value = params.value ?? '91 cm';
  const [entrance, setEntrance] = useState('Rear entrance');
  const [notes, setNotes] = useState('Public entrance via the side lane.');
  const [saving, setSaving] = useState(false);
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

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar title="Review measurement" />
        <View style={styles.heading}>
          <ThemedText type="title">Check the details</ThemedText>
          <ThemedText tone="muted">You can edit the entrance information before saving.</ThemedText>
        </View>
        <Card style={styles.resultCard}>
          <View style={[styles.resultIcon, { backgroundColor: primary + '15' }]}>
            <Ionicons
              name={
                kind.includes('Ramp')
                  ? 'trending-up-outline'
                  : kind.includes('Step')
                    ? 'swap-vertical-outline'
                    : 'resize-outline'
              }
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
        <Field label="Venue" value={venue} editable={false} />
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
        <View style={styles.location}>
          <Ionicons name="location-outline" size={21} color={primary} />
          <View style={styles.locationCopy}>
            <ThemedText style={styles.locationTitle}>Location attached</ThemedText>
            <ThemedText tone="muted" style={styles.small}>
              Newtown NSW · GPS placeholder
            </ThemedText>
          </View>
          <Ionicons name="checkmark-circle" size={22} color={primary} />
        </View>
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
            disabled={!entrance.trim()}
            style={styles.action}
            onPress={save}
          />
        </View>
      </View>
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
    backgroundColor: '#E6F2EE',
    borderRadius: 14,
  },
  locationCopy: { flex: 1, gap: 2 },
  locationTitle: { color: '#22483E', fontWeight: '700' },
  small: { fontSize: 12, color: '#37685B' },
  actions: { marginTop: 'auto', flexDirection: 'row', gap: Space.sm },
  action: { flex: 1 },
});

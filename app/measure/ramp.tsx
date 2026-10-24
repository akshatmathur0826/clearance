import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { rampVerdict } from '@/lib/standards';
import { useRampGradient } from '@/hooks/use-ramp-gradient';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function RampMeasurement() {
  const { venue, venueId, newVenue } = useLocalSearchParams<{
    venue?: string;
    venueId?: string;
    newVenue?: string;
  }>();
  const [active, setActive] = useState(false);
  const [run, setRun] = useState(0);
  const { available, degrees, ratio, stable: settled, calibrated } = useRampGradient(active, run);
  // A sensor found missing drops back to the resting state rather than "Measuring…" forever.
  const measuring = active && available !== false;
  const primary = useThemeColor({}, 'primary');
  const onPrimary = useThemeColor({}, 'onPrimary');
  const danger = useThemeColor({}, 'danger');
  const success = useThemeColor({}, 'success');

  const reading = degrees === null ? '--°' : `${degrees.toFixed(1)}°`;
  const verdict = ratio ? rampVerdict(ratio) : null;

  // Said aloud once it settles: someone using a screen reader cannot watch the number stop.
  useEffect(() => {
    if (settled && ratio)
      AccessibilityInfo.announceForAccessibility(`Measured ${ratio}, ${reading}`);
  }, [settled, ratio, reading]);
  // Tinted only once settled, so it does not flicker between pass and fail.
  const slopeColour = !settled ? primary : verdict?.ok === false ? danger : success;
  /** The wedge follows the reading; a nominal angle before measuring, clamped so it fits. */
  const drawnAngle = measuring ? Math.min(degrees ?? 0, 20) : 8;
  const status = !available
    ? 'This device has no accelerometer'
    : !measuring
      ? 'Rest the phone flat on the ramp'
      : settled
        ? 'Measured'
        : 'Hold the phone still';
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar title="Ramp gradient" />
        <View style={[styles.sensor, { backgroundColor: primary + '10' }]}>
          <View style={styles.diagram}>
            {/* Everything above the slope is clipped away, leaving the wedge. */}
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: slopeColour + '28',
                  transform: [{ rotate: `-${drawnAngle}deg` }],
                },
              ]}
            />
            <View style={[styles.ground, { backgroundColor: slopeColour + '66' }]} />
            <View
              style={[
                styles.slope,
                { backgroundColor: slopeColour, transform: [{ rotate: `-${drawnAngle}deg` }] },
              ]}
            />
          </View>
          <ThemedText tone="muted">{status}</ThemedText>
          <ThemedText type="display">{reading}</ThemedText>
          <Pill label={ratio ?? 'Not measured yet'} tone="muted" style={styles.pill} />
        </View>
        <View style={styles.instructions}>
          {[
            'Place the phone lengthways on the slope, screen facing up.',
            'Hold it still for two seconds.',
          ].map((text, index) => (
            <View key={text} style={styles.step}>
              <View style={[styles.number, { backgroundColor: primary }]}>
                <ThemedText style={[styles.numberText, { color: onPrimary }]}>
                  {index + 1}
                </ThemedText>
              </View>
              <ThemedText style={styles.stepText}>{text}</ThemedText>
            </View>
          ))}
        </View>
        {!measuring ? (
          <AppButton
            label="Start measurement"
            icon="speedometer-outline"
            disabled={available === false}
            onPress={() => setActive(true)}
          />
        ) : (
          <AppButton
            label={settled ? 'Continue to review' : 'Measuring…'}
            icon="checkmark-circle-outline"
            disabled={!settled}
            onPress={() => {
              const value = `${ratio} (${degrees?.toFixed(1)}°)`;
              setActive(false);
              router.push({
                pathname: '/review',
                params: { venue, venueId, newVenue, kind: 'Ramp gradient', value },
              });
            }}
          />
        )}
        {measuring ? (
          <AppButton
            label="Measure again"
            variant="ghost"
            onPress={() => setRun((value) => value + 1)}
          />
        ) : null}
        {!calibrated ? (
          <ThemedText tone="muted" style={styles.calibrationNote}>
            This phone has not been calibrated. A camera bump can shift a reading by a degree or two
            — calibrate once in Settings.
          </ThemedText>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Space.lg, paddingBottom: Space.lg, gap: Space.lg },
  sensor: {
    flex: 1,
    minHeight: 330,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  diagram: { width: 240, height: 104, marginBottom: Space.md, overflow: 'hidden' },
  // Rotated about the foot of the slope; the stage clips at the ground line,
  // leaving the wedge.
  fill: {
    position: 'absolute',
    left: 0,
    top: 100,
    // Oversized so the stage crops the far end square.
    width: 320,
    height: 200,
    transformOrigin: 'left top',
  },
  ground: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, borderRadius: 2 },
  slope: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 320,
    height: 5,
    transformOrigin: 'left center',
  },
  pill: { alignSelf: 'center' },
  instructions: { gap: Space.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontWeight: '800' },
  stepText: { flex: 1 },
  calibrationNote: { textAlign: 'center' },
});

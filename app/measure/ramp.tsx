import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function RampMeasurement() {
  const { venue = 'King Street Thai' } = useLocalSearchParams<{ venue?: string }>();
  const [measured, setMeasured] = useState(false);
  const primary = useThemeColor({}, 'primary');

  // The real sensor reading can replace this state later.
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar title="Ramp gradient" action={<Pill label="Demo" />} />
        <View style={[styles.sensor, { backgroundColor: primary + '10' }]}>
          <View style={styles.diagram}>
            <View style={[styles.ground, { backgroundColor: primary }]} />
            <View style={[styles.slope, { backgroundColor: primary }]} />
            <View style={[styles.phone, measured && styles.phoneMeasured]}>
              <Ionicons name="phone-portrait-outline" size={50} color="white" />
            </View>
          </View>
          <ThemedText tone="muted">
            {measured ? 'Reading stable' : 'Rest the phone flat on the ramp'}
          </ThemedText>
          <ThemedText type="display">{measured ? '3.8°' : '--°'}</ThemedText>
          <Pill
            label={measured ? 'Approx. 1:15' : 'Waiting for sensor'}
            icon={measured ? 'checkmark-circle' : 'time-outline'}
            tone={measured ? 'success' : 'muted'}
          />
        </View>
        <View style={styles.instructions}>
          <View style={styles.step}>
            <View style={[styles.number, { backgroundColor: primary }]}>
              <ThemedText style={styles.numberText}>1</ThemedText>
            </View>
            <ThemedText style={styles.stepText}>
              Place the phone lengthways on the slope.
            </ThemedText>
          </View>
          <View style={styles.step}>
            <View style={[styles.number, { backgroundColor: primary }]}>
              <ThemedText style={styles.numberText}>2</ThemedText>
            </View>
            <ThemedText style={styles.stepText}>Hold it still for two seconds.</ThemedText>
          </View>
        </View>
        {!measured ? (
          <AppButton
            label="Start simulated measurement"
            icon="speedometer-outline"
            onPress={() => setMeasured(true)}
          />
        ) : (
          <AppButton
            label="Continue to review"
            icon="checkmark-circle-outline"
            onPress={() =>
              router.push({
                pathname: '/review',
                params: { venue, kind: 'Ramp gradient', value: '1:15 (3.8°)' },
              })
            }
          />
        )}
        {measured ? (
          <AppButton label="Measure again" variant="ghost" onPress={() => setMeasured(false)} />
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
  diagram: { width: 260, height: 130, marginBottom: Space.md },
  ground: { position: 'absolute', bottom: 16, left: 12, right: 12, height: 5, borderRadius: 3 },
  slope: {
    position: 'absolute',
    bottom: 57,
    left: 18,
    width: 220,
    height: 6,
    borderRadius: 3,
    transform: [{ rotate: '-20deg' }],
  },
  phone: {
    position: 'absolute',
    bottom: 69,
    left: 100,
    width: 60,
    height: 76,
    borderRadius: 12,
    backgroundColor: '#68736F',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '70deg' }],
  },
  phoneMeasured: { backgroundColor: '#237653' },
  instructions: { gap: Space.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { color: 'white', fontWeight: '800' },
  stepText: { flex: 1 },
});

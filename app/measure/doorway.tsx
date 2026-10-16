import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { AppButton, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function DoorwayMeasurement() {
  const { venue, venueId, newVenue } = useLocalSearchParams<{
    venue?: string;
    venueId?: string;
    newVenue?: string;
  }>();
  const [leftSet, setLeftSet] = useState(false);
  const [rightSet, setRightSet] = useState(false);
  const primary = useThemeColor({}, 'primary');
  const complete = leftSet && rightSet;

  // For now this copies the two-point flow from the paper prototype.
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar title="Doorway width" action={<Pill label="Demo" />} />
        <View style={styles.camera}>
          <View style={styles.door}>
            <View style={styles.doorInner} />
          </View>
          <View style={styles.targetLine} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Set left doorway edge"
            onPress={() => setLeftSet(true)}
            style={[styles.target, styles.leftTarget, leftSet && { backgroundColor: primary }]}>
            <Ionicons name={leftSet ? 'checkmark' : 'add'} size={20} color="white" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Set right doorway edge"
            onPress={() => setRightSet(true)}
            style={[styles.target, styles.rightTarget, rightSet && { backgroundColor: primary }]}>
            <Ionicons name={rightSet ? 'checkmark' : 'add'} size={20} color="white" />
          </Pressable>
          <View style={styles.cameraLabel}>
            <Ionicons name="scan-outline" size={18} color="white" />
            <ThemedText style={styles.cameraLabelText}>
              {complete ? 'Both edges captured' : 'Tap each doorway edge'}
            </ThemedText>
          </View>
        </View>
        <View style={styles.result}>
          <ThemedText tone="muted">Measured width</ThemedText>
          <ThemedText type="display">{complete ? '91 cm' : '-- cm'}</ThemedText>
          <ThemedText tone="muted" style={styles.center}>
            Keep the full doorway visible and capture the inside edge of each frame.
          </ThemedText>
        </View>
        <AppButton
          label={complete ? 'Continue to review' : 'Set both points to continue'}
          icon="checkmark-circle-outline"
          disabled={!complete}
          onPress={() =>
            router.push({
              pathname: '/review',
              params: { venue, venueId, newVenue, kind: 'Doorway width', value: '91 cm' },
            })
          }
        />
        <AppButton
          label="Reset points"
          variant="ghost"
          onPress={() => {
            setLeftSet(false);
            setRightSet(false);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Space.lg, paddingBottom: Space.lg, gap: Space.md },
  camera: {
    flex: 1,
    minHeight: 330,
    backgroundColor: '#36433E',
    borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  door: {
    width: '54%',
    height: '72%',
    borderWidth: 12,
    borderBottomWidth: 0,
    borderColor: '#A8AAA5',
    backgroundColor: '#242B28',
  },
  // The door handle, kept clear of the measuring line so it does not read as
  // a mark on it.
  doorInner: {
    position: 'absolute',
    top: '60%',
    right: 15,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#D9A84F',
  },
  // The line and both handles hang off the same 50% mark, offset by half their
  // own height, so the line runs through the handles' centres at any card size.
  targetLine: {
    position: 'absolute',
    top: '50%',
    marginTop: -1,
    left: '24%',
    width: '52%',
    height: 2,
    backgroundColor: 'white',
  },
  target: {
    position: 'absolute',
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#757C79',
    borderWidth: 3,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftTarget: { left: '21%' },
  rightTarget: { right: '21%' },
  cameraLabel: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#00000099',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cameraLabelText: { color: 'white', fontWeight: '700', fontSize: 13 },
  result: { alignItems: 'center', gap: 3 },
  center: { textAlign: 'center', fontSize: 13 },
});

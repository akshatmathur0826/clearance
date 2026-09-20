import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { TopBar } from '@/components/top-bar';
import { Card, Pill } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

function MeasurementOption({
  icon,
  title,
  description,
  badge,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  badge: string;
  onPress: () => void;
}) {
  const primary = useThemeColor({}, 'primary');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Measure ${title}`} onPress={onPress}>
      <Card style={styles.option}>
        <View style={[styles.optionIcon, { backgroundColor: primary + '15' }]}>
          <Ionicons name={icon} size={30} color={primary} />
        </View>
        <View style={styles.optionCopy}>
          <View style={styles.titleRow}>
            <ThemedText type="heading">{title}</ThemedText>
            <Pill label={badge} />
          </View>
          <ThemedText tone="muted">{description}</ThemedText>
        </View>
        <Ionicons name="chevron-forward" size={22} color={primary} />
      </Card>
    </Pressable>
  );
}

export default function ChooseMeasurement() {
  const { venue = 'King Street Thai' } = useLocalSearchParams<{ venue?: string }>();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <TopBar title="Add a measurement" />
        <View style={styles.intro}>
          <ThemedText type="title">What are you measuring?</ThemedText>
          <ThemedText tone="muted">
            Choose a feature at {venue}. This progress build uses a guided simulation.
          </ThemedText>
        </View>
        <MeasurementOption
          icon="resize-outline"
          title="Doorway width"
          description="Point the camera at both edges of the doorway."
          badge="Camera"
          onPress={() => router.push({ pathname: '/measure/doorway', params: { venue } })}
        />
        <MeasurementOption
          icon="trending-up-outline"
          title="Ramp gradient"
          description="Rest your phone flat on the slope for two seconds."
          badge="Motion sensor"
          onPress={() => router.push({ pathname: '/measure/ramp', params: { venue } })}
        />
        <MeasurementOption
          icon="swap-vertical-outline"
          title="Step height"
          description="Record the rise at the entrance."
          badge="Coming next"
          onPress={() =>
            router.push({
              pathname: '/review',
              params: { venue, kind: 'Step height', value: '8 cm' },
            })
          }
        />
        <View style={styles.tip}>
          <Ionicons name="shield-checkmark-outline" size={22} color="#176B5B" />
          <View style={styles.tipCopy}>
            <ThemedText style={styles.tipTitle}>Measure safely</ThemedText>
            <ThemedText style={styles.tipText}>
              Stay clear of traffic and do not block the entrance while recording.
            </ThemedText>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Space.lg, gap: Space.md },
  intro: { gap: Space.xs, marginBottom: Space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  optionIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: { flex: 1, gap: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, flexWrap: 'wrap' },
  tip: {
    marginTop: 'auto',
    marginBottom: Space.lg,
    flexDirection: 'row',
    gap: Space.sm,
    backgroundColor: '#E6F2EE',
    borderRadius: 14,
    padding: Space.md,
  },
  tipCopy: { flex: 1, gap: 3 },
  tipTitle: { color: '#22483E', fontWeight: '700' },
  tipText: { color: '#37685B', fontSize: 13 },
});

import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { AppButton, Card } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function DoorwayMeasurementWeb() {
  const primary = useThemeColor({}, 'primary');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <Card style={styles.card}>
          <Ionicons name="phone-portrait-outline" size={48} color={primary} />
          <ThemedText accessibilityRole="header" type="title">
            Use a supported phone
          </ThemedText>
          <ThemedText tone="muted" style={styles.message}>
            Doorway measurement uses ARKit on iOS and ARCore on Android, so it is not available in
            the web version.
          </ThemedText>
          <AppButton label="Go back" onPress={() => router.back()} />
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', padding: Space.lg },
  card: { alignItems: 'center', gap: Space.md },
  message: { textAlign: 'center' },
});

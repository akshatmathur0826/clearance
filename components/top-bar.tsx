import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export function TopBar({ title, action }: { title: string; action?: React.ReactNode }) {
  const primary = useThemeColor({}, 'primary');
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        hitSlop={4}
        style={styles.back}>
        <Ionicons name="arrow-back" size={24} color={primary} />
      </Pressable>
      <ThemedText type="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      <View style={styles.action}>{action}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -11 },
  title: { flex: 1 },
  action: { minWidth: 32, alignItems: 'flex-end' },
});

import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { VenueMapProps } from '@/components/venue-map';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

/**
 * Web stand-in for the map.
 *
 * react-native-maps is native-only, so on web the same venues are offered as a
 * list. Selecting one behaves exactly as tapping its pin does, which keeps the
 * rest of the screen working in a browser.
 */
export function VenueMap({ venues, selectedId, onSelect, style }: VenueMapProps) {
  const primary = useThemeColor({}, 'primary');
  const muted = useThemeColor({}, 'muted');
  const border = useThemeColor({}, 'border');
  const surface = useThemeColor({}, 'surface');

  return (
    <View style={[styles.wrap, { borderColor: border, backgroundColor: surface }, style]}>
      <View style={styles.notice}>
        <Ionicons name="map-outline" size={18} color={muted} />
        <ThemedText tone="muted" style={styles.noticeText}>
          The map runs on iOS and Android. Pick a venue to preview it.
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {venues.map((venue) => {
          const isSelected = venue.id === selectedId;
          return (
            <Pressable
              key={venue.id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${venue.name}, ${venue.category}`}
              onPress={() => onSelect(venue)}
              style={[
                styles.row,
                { borderColor: isSelected ? primary : border },
                isSelected && { backgroundColor: primary + '12' },
              ]}>
              <Ionicons name="location" size={20} color={isSelected ? primary : muted} />
              <View style={styles.rowCopy}>
                <ThemedText type="heading">{venue.name}</ThemedText>
                <ThemedText tone="muted" style={styles.address}>
                  {venue.address}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    minHeight: 260,
    borderWidth: 1,
    borderRadius: 20,
    padding: Space.md,
    gap: Space.sm,
  },
  notice: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  noticeText: { flex: 1, fontSize: 13 },
  list: { gap: Space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    borderWidth: 1,
    borderRadius: 14,
    padding: Space.sm,
  },
  rowCopy: { flex: 1 },
  address: { fontSize: 12 },
});

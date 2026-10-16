import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Card, Pill } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { isVerified, useVenues } from '@/lib/venues';

export default function Favourites() {
  const venues = useVenues();
  const primary = useThemeColor({}, 'primary');
  return (
    <Screen title="Saved venues" summary="Quick access to places you want to visit">
      {venues.slice(0, 2).map((venue) => (
        <Pressable
          key={venue.id}
          onPress={() => router.push({ pathname: '/venue/[id]', params: { id: venue.id } })}>
          <Card style={styles.card}>
            <View style={[styles.icon, { backgroundColor: primary + '15' }]}>
              <Ionicons name="business-outline" size={22} color={primary} />
            </View>
            <View style={styles.copy}>
              <ThemedText type="heading">{venue.name}</ThemedText>
              <ThemedText tone="muted">{venue.address}</ThemedText>
              <View style={styles.tags}>
                <Pill
                  label={`${venue.entrances.length} entrance${venue.entrances.length === 1 ? '' : 's'}`}
                  icon="enter-outline"
                />
                {isVerified(venue) ? (
                  <Pill label="Verified data" icon="checkmark-circle" tone="success" />
                ) : null}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={22} color={primary} />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 4 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
});

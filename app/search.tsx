import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Card, Pill } from '@/components/ui';
import { VENUES } from '@/constants/demo-data';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function Search() {
  const [query, setQuery] = useState('');
  const text = useThemeColor({}, 'text');
  const border = useThemeColor({}, 'border');
  const surface = useThemeColor({}, 'surface');
  const muted = useThemeColor({}, 'muted');
  const primary = useThemeColor({}, 'primary');
  const results = useMemo(
    () =>
      VENUES.filter((venue) =>
        `${venue.name} ${venue.address} ${venue.category}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [query],
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <View style={styles.searchRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={25} color={primary} />
          </Pressable>
          <View style={[styles.search, { backgroundColor: surface, borderColor: border }]}>
            <Ionicons name="search" size={20} color={muted} />
            <TextInput
              autoFocus
              accessibilityLabel="Search venues"
              placeholder="Search venue or suburb"
              placeholderTextColor={muted}
              value={query}
              onChangeText={setQuery}
              style={[styles.input, { color: text }]}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={20} color={muted} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <ThemedText type="heading">
          {query ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Nearby venues'}
        </ThemedText>
        {results.map((venue) => (
          <Pressable
            key={venue.id}
            onPress={() => router.push({ pathname: '/venue/[id]', params: { id: venue.id } })}>
            <Card style={styles.result}>
              <View style={[styles.resultIcon, { backgroundColor: primary + '15' }]}>
                <Ionicons name="location-outline" size={22} color={primary} />
              </View>
              <View style={styles.resultCopy}>
                <ThemedText type="heading">{venue.name}</ThemedText>
                <ThemedText tone="muted">
                  {venue.distance} · {venue.category}
                </ThemedText>
                <View style={styles.tags}>
                  <Pill
                    label={`${venue.entrances.length} entrance${venue.entrances.length > 1 ? 's' : ''}`}
                  />
                  {venue.verified ? (
                    <Pill label="Verified" icon="checkmark-circle" tone="success" />
                  ) : (
                    <Pill label="Needs details" tone="muted" />
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={22} color={primary} />
            </Card>
          </Pressable>
        ))}
        {!results.length ? (
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={42} color={muted} />
            <ThemedText type="heading">No venues found</ThemedText>
            <ThemedText tone="muted">Try a venue name, category, or suburb.</ThemedText>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, padding: Space.lg, gap: Space.md },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  search: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.md,
    gap: Space.sm,
  },
  input: { flex: 1, fontSize: 16 },
  result: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  resultIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCopy: { flex: 1, gap: 3 },
  tags: { flexDirection: 'row', gap: 6, marginTop: 3, flexWrap: 'wrap' },
  empty: { alignItems: 'center', gap: Space.sm, paddingVertical: 70 },
});

import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';

type Props = {
  title: string;
  /** One line saying what this screen is for, shown under the title. */
  summary?: string;
  children?: React.ReactNode;
};

/** Shared frame for every screen: safe area, title, and a content column. */
export function Screen({ title, summary, children }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.body}>
        <ThemedText type="title">{title}</ThemedText>
        {summary ? <ThemedText tone="muted">{summary}</ThemedText> : null}
        <View style={styles.content}>{children}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1, padding: Space.lg, gap: Space.md },
  content: { flex: 1, gap: Space.sm },
});

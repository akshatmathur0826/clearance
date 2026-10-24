import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';

type Props = {
  title: string;
  /** One line saying what this screen is for, shown under the title. */
  summary?: string;
  children?: React.ReactNode;
  scroll?: boolean;
};

/** Shared frame for every screen: safe area, title, and a content column. */
export function Screen({ title, summary, children, scroll = true }: Props) {
  const content = (
    <View style={styles.body}>
      <View style={styles.heading}>
        <ThemedText type="title" accessibilityRole="header">
          {title}
        </ThemedText>
        {summary ? <ThemedText tone="muted">{summary}</ThemedText> : null}
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { flexGrow: 1 },
  body: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: Space.xl,
    gap: Space.lg,
  },
  heading: { gap: Space.xs },
  content: { flex: 1, gap: Space.sm },
});

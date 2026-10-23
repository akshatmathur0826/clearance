import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogBox } from 'react-native';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Firestore logs every failed connection attempt while offline, which the app
// already handles. Kept out of the on-screen overlay, where it covers the
// bottom of the screen; it still prints to the terminal.
LogBox.ignoreLogs(['@firebase/firestore']);

/** Expo Router's navigation theme, filled in from our own tokens. */
function navigationTheme(scheme: 'light' | 'dark') {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const palette = Colors[scheme];

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.primary,
      background: palette.background,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
      notification: palette.danger,
    },
  };
}

export default function RootLayout() {
  const scheme = useColorScheme();

  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
        <Stack.Screen name="search" />
        <Stack.Screen name="venue/[id]" />
        <Stack.Screen name="measure/index" />
        <Stack.Screen name="measure/doorway" />
        <Stack.Screen name="measure/ramp" />
        <Stack.Screen name="measure/lift" />
        <Stack.Screen name="review" />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

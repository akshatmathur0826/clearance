import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { AppButton, BrandMark, Field } from '@/components/ui';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export default function Login() {
  const [email, setEmail] = useState('demo@clearance.app');
  const [password, setPassword] = useState('demo1234');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const background = useThemeColor({}, 'background');
  const muted = useThemeColor({}, 'muted');

  const emailError =
    submitted && !/^\S+@\S+\.\S+$/.test(email) ? 'Enter a valid email address.' : undefined;
  const passwordError =
    submitted && password.length < 6 ? 'Password must be at least 6 characters.' : undefined;

  function signIn() {
    // Basic checks are enough for the progress demo.
    setSubmitted(true);
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 6) return;

    // Small delay so the loading state is easy to see.
    setLoading(true);
    setTimeout(() => router.replace('/(tabs)'), 450);
  }

  function socialSignIn(provider: string) {
    Alert.alert(`${provider} sign in`, 'Authentication is simulated for this progress demo.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', onPress: () => router.replace('/(tabs)') },
    ]);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.intro}>
            <BrandMark size={64} />
            <View style={styles.introCopy}>
              <ThemedText type="display" accessibilityRole="header">
                Clearance
              </ThemedText>
              <ThemedText tone="muted" style={styles.tagline}>
                Know the entrance before you arrive.
              </ThemedText>
            </View>
          </View>

          <View style={styles.form}>
            <View style={styles.welcome}>
              <ThemedText type="title">Welcome back</ThemedText>
              <ThemedText tone="muted">
                Sign in to find and share measured accessibility details.
              </ThemedText>
            </View>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={emailError}
            />
            <View>
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                autoComplete="password"
                error={passwordError}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((value) => !value)}
                style={styles.eye}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={21}
                  color={muted}
                />
              </Pressable>
            </View>
            <Pressable
              onPress={() =>
                Alert.alert('Reset link sent', 'For the demo, no email is actually sent.')
              }>
              <ThemedText tone="primary" style={styles.forgot}>
                Forgot password?
              </ThemedText>
            </Pressable>
            <AppButton label="Sign in" icon="log-in-outline" loading={loading} onPress={signIn} />

            <View style={styles.divider}>
              <View style={[styles.line, { backgroundColor: muted + '50' }]} />
              <ThemedText tone="muted" style={styles.or}>
                or continue with
              </ThemedText>
              <View style={[styles.line, { backgroundColor: muted + '50' }]} />
            </View>
            <View style={styles.socialRow}>
              <AppButton
                label="Google"
                icon="logo-google"
                variant="secondary"
                onPress={() => socialSignIn('Google')}
                style={styles.social}
              />
              <AppButton
                label="Apple"
                icon="logo-apple"
                variant="secondary"
                onPress={() => socialSignIn('Apple')}
                style={styles.social}
              />
            </View>
            <ThemedText tone="muted" style={styles.demoHint}>
              Demo credentials are pre-filled.
            </ThemedText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Space.lg,
    gap: 42,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  intro: { alignItems: 'center', gap: Space.md },
  introCopy: { alignItems: 'center', gap: Space.xs },
  tagline: { fontSize: 17, textAlign: 'center' },
  form: { gap: Space.md },
  welcome: { gap: Space.xs, marginBottom: Space.xs },
  eye: { position: 'absolute', right: 14, top: 39, padding: 8 },
  forgot: { fontWeight: '700', alignSelf: 'flex-end' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, marginVertical: Space.xs },
  line: { height: 1, flex: 1 },
  or: { fontSize: 12 },
  socialRow: { flexDirection: 'row', gap: Space.sm },
  social: { flex: 1 },
  demoHint: { fontSize: 12, textAlign: 'center' },
});

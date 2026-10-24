import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import {
  AccessibilityInfo,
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
import { auth, register, signIn, useSession } from '@/lib/auth';

const EMAIL = /^\S+@\S+\.\S+$/;

export default function Login() {
  const session = useSession();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [showPassword, setShowPassword] = useState(false);
  const background = useThemeColor({}, 'background');
  const danger = useThemeColor({}, 'danger');
  const muted = useThemeColor({}, 'muted');

  // Without Firebase configured there are no accounts, so go straight to the map.
  if (!auth || session.account) return <Redirect href="/(tabs)" />;
  if (!session.ready)
    return <SafeAreaView style={[styles.safe, { backgroundColor: background }]} />;

  const emailError = submitted && !EMAIL.test(email) ? 'Enter a valid email address.' : undefined;
  const passwordError =
    submitted && password.length < 6 ? 'Use a password of at least six characters.' : undefined;

  async function submit() {
    setSubmitted(true);
    setFailure(undefined);
    if (!EMAIL.test(email) || password.length < 6) {
      AccessibilityInfo.announceForAccessibility('Check the email and password fields.');
      return;
    }

    setLoading(true);
    const problem = await (registering ? register(email, password) : signIn(email, password));
    setLoading(false);
    // On success the session listener swaps this screen for the map.
    if (problem) {
      setFailure(problem);
      AccessibilityInfo.announceForAccessibility(problem);
    }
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
              <ThemedText accessibilityRole="header" type="title">
                {registering ? 'Create an account' : 'Welcome back'}
              </ThemedText>
              <ThemedText tone="muted">
                {registering
                  ? 'Your readings are credited to you and your saved venues follow you between phones.'
                  : 'Sign in to find and share measured accessibility details.'}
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
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              autoComplete={registering ? 'new-password' : 'password'}
              error={passwordError}
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  onPress={() => setShowPassword((value) => !value)}
                  hitSlop={4}
                  style={styles.eye}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={21}
                    color={muted}
                  />
                </Pressable>
              }
            />
            {failure ? (
              <ThemedText style={[styles.failure, { color: danger }]}>{failure}</ThemedText>
            ) : null}
            <AppButton
              label={registering ? 'Create account' : 'Sign in'}
              icon={registering ? 'person-add-outline' : 'log-in-outline'}
              loading={loading}
              onPress={submit}
            />

            <Pressable
              accessibilityRole="button"
              style={styles.swapButton}
              onPress={() => {
                setRegistering((value) => !value);
                setSubmitted(false);
                setFailure(undefined);
              }}>
              <ThemedText tone="primary" style={styles.swap}>
                {registering ? 'I already have an account' : 'Create an account'}
              </ThemedText>
            </Pressable>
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
  eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  failure: { textAlign: 'center' },
  swap: { fontWeight: '700', textAlign: 'center' },
  swapButton: { minHeight: 44, justifyContent: 'center' },
});

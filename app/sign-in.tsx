import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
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
import { auth, register, resetPassword, signIn, useSession } from '@/lib/auth';

const EMAIL = /^\S+@\S+\.\S+$/;

export default function Login() {
  const session = useSession();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('demo@clearance.app');
  const [password, setPassword] = useState('demo1234');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string>();
  const [showPassword, setShowPassword] = useState(false);
  const background = useThemeColor({}, 'background');
  const danger = useThemeColor({}, 'danger');
  const muted = useThemeColor({}, 'muted');

  // A clone without Firebase configured has no accounts to sign in to, so it
  // opens on the map instead of on a door it cannot unlock.
  if (!auth || session.account) return <Redirect href="/(tabs)" />;
  if (!session.ready)
    return <SafeAreaView style={[styles.safe, { backgroundColor: background }]} />;

  const emailError = submitted && !EMAIL.test(email) ? 'Enter a valid email address.' : undefined;
  const passwordError =
    submitted && password.length < 6 ? 'Use a password of at least six characters.' : undefined;

  async function submit() {
    setSubmitted(true);
    setFailure(undefined);
    if (!EMAIL.test(email) || password.length < 6) return;

    setLoading(true);
    const problem = await (registering ? register(email, password) : signIn(email, password));
    setLoading(false);
    // On success the session listener swaps this screen for the map.
    if (problem) setFailure(problem);
  }

  async function forgotPassword() {
    if (!EMAIL.test(email)) {
      setSubmitted(true);
      return;
    }
    const problem = await resetPassword(email);
    Alert.alert(
      problem ? 'Could not send the email' : 'Check your inbox',
      problem ?? `A link to set a new password is on its way to ${email.trim()}.`,
    );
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
              <ThemedText type="title">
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
            <View>
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                autoComplete={registering ? 'new-password' : 'password'}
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
            {registering ? null : (
              <Pressable accessibilityRole="button" onPress={forgotPassword}>
                <ThemedText tone="primary" style={styles.forgot}>
                  Forgot password?
                </ThemedText>
              </Pressable>
            )}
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
  eye: { position: 'absolute', right: 14, top: 39, padding: 8 },
  forgot: { fontWeight: '700', alignSelf: 'flex-end' },
  failure: { textAlign: 'center' },
  swap: { fontWeight: '700', textAlign: 'center' },
});

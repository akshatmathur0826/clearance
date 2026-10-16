import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { Screen } from '@/components/screen';
import { AppButton, Card } from '@/components/ui';
import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { readGravity } from '@/hooks/use-ramp-gradient';
import { useThemeColor } from '@/hooks/use-theme-color';
import { clearCalibration, setCalibration, useCalibration } from '@/lib/calibration';
import { auth, leave, useSession } from '@/lib/auth';
import { useWaitingUploads } from '@/lib/measurements';

function Row({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  const primary = useThemeColor({}, 'primary');
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Ionicons name={icon} size={22} color={primary} />
      <View style={styles.rowCopy}>
        <ThemedText style={styles.rowTitle}>{title}</ThemedText>
        {subtitle ? (
          <ThemedText tone="muted" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={primary} />
    </Pressable>
  );
}

export default function Settings() {
  const [calibrating, setCalibrating] = useState(false);
  const waiting = useWaitingUploads();
  const border = useThemeColor({}, 'border');
  const { account } = useSession();
  const calibration = useCalibration();
  const primary = useThemeColor({}, 'primary');

  /**
   * Records how this handset sits on a flat surface, so the camera bump is not
   * read as part of a ramp's slope. Stays on the device — see lib/calibration.ts.
   */
  function calibrate() {
    Alert.alert(
      'Calibrate this phone',
      'Put the phone face up on a flat surface and leave it there. It takes a couple of seconds.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: async () => {
            setCalibrating(true);
            await setCalibration(await readGravity());
            setCalibrating(false);
            Alert.alert('Calibrated', 'Ramp readings on this phone are now corrected.');
          },
        },
      ],
    );
  }
  return (
    <Screen title="Settings" summary="Your profile and measurement preferences">
      <Card style={styles.profile}>
        <View style={[styles.avatar, { backgroundColor: primary }]}>
          <ThemedText style={styles.initials}>
            {(account?.email ?? 'G').slice(0, 2).toUpperCase()}
          </ThemedText>
        </View>
        <View style={styles.profileCopy}>
          <ThemedText type="heading">{account ? 'Signed in' : 'Guest'}</ThemedText>
          <ThemedText tone="muted">
            {account?.email ?? 'No account on this build — readings are shared anonymously.'}
          </ThemedText>
        </View>
        {account ? <Ionicons name="checkmark-circle" size={24} color={primary} /> : null}
      </Card>

      <ThemedText type="heading" style={styles.section}>
        Preferences
      </ThemedText>
      <Card>
        {/* Readings taken without a connection are kept here and uploaded on
            the next screen that loads them, so this row is the only place the
            queue is visible. */}
        <View style={styles.row}>
          <Ionicons
            name={waiting ? 'cloud-offline-outline' : 'cloud-done-outline'}
            size={22}
            color={primary}
          />
          <View style={styles.rowCopy}>
            <ThemedText style={styles.rowTitle}>
              {waiting
                ? `${waiting} reading${waiting > 1 ? 's' : ''} waiting on this phone`
                : 'Everything you measured is shared'}
            </ThemedText>
            <ThemedText tone="muted" style={styles.subtitle}>
              {waiting
                ? 'They upload on their own once a connection returns.'
                : 'Readings taken offline upload as soon as you are back on.'}
            </ThemedText>
          </View>
        </View>
        <View style={[styles.separator, { backgroundColor: border }]} />
        <Row
          icon="speedometer-outline"
          title={calibrating ? 'Calibrating…' : 'Calibrate this phone'}
          subtitle={
            calibration
              ? 'Calibrated. Tap to clear and measure again.'
              : 'Corrects the tilt your camera bump adds to a reading'
          }
          onPress={calibrating ? () => {} : calibration ? clearCalibration : calibrate}
        />
        <Row
          icon="accessibility-outline"
          title="Accessibility preferences"
          subtitle="Set your minimum doorway width"
          onPress={() =>
            Alert.alert(
              'Coming next',
              'Personal accessibility preferences will be added after the progress demo.',
            )
          }
        />
        <View style={[styles.separator, { backgroundColor: border }]} />
        <Row
          icon="help-circle-outline"
          title="Measurement guide"
          onPress={() => router.push('/measure')}
        />
      </Card>

      <ThemedText type="heading" style={styles.section}>
        About
      </ThemedText>
      <Card>
        <Row
          icon="information-circle-outline"
          title="About Clearance"
          subtitle={`Version ${Constants.expoConfig?.version ?? ''}`}
          onPress={() =>
            Alert.alert(
              'Clearance',
              'Objective accessibility measurements, shared by the community.',
            )
          }
        />
      </Card>
      {auth ? (
        <AppButton
          label="Sign out"
          icon="log-out-outline"
          variant="secondary"
          onPress={() => void leave()}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: 'white', fontWeight: '800' },
  profileCopy: { flex: 1, gap: 2 },
  section: { marginTop: Space.sm },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  rowCopy: { flex: 1, gap: 2 },
  rowTitle: { fontWeight: '600' },
  subtitle: { fontSize: 12 },
  separator: { height: 1 },
});

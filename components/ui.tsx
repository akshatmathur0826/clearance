import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Space } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function BrandMark({ size = 54 }: { size?: number }) {
  const primary = useThemeColor({}, 'primary');
  const onPrimary = useThemeColor({}, 'onPrimary');

  return (
    <View
      accessibilityElementsHidden
      style={[
        styles.brand,
        { width: size, height: size, borderRadius: size / 3, backgroundColor: primary },
      ]}>
      <Ionicons name="resize-outline" size={size * 0.52} color={onPrimary} />
    </View>
  );
}

export function AppButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const primary = useThemeColor({}, 'primary');
  const onPrimary = useThemeColor({}, 'onPrimary');
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  const danger = useThemeColor({}, 'danger');
  const text = useThemeColor({}, 'text');
  const backgroundColor =
    variant === 'primary'
      ? primary
      : variant === 'danger'
        ? danger
        : variant === 'ghost'
          ? 'transparent'
          : surface;
  const color =
    variant === 'primary' || variant === 'danger'
      ? onPrimary
      : variant === 'ghost'
        ? primary
        : text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, borderColor: variant === 'secondary' ? border : backgroundColor },
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={19} color={color} /> : null}
          <ThemedText style={[styles.buttonText, { color }]}>{label}</ThemedText>
        </>
      )}
    </Pressable>
  );
}

/**
 * A labelled text input.
 *
 * `trailing` sits inside the right edge, centred on the input itself rather
 * than on the label-and-input block, so it stays put when an error appears.
 */
export function Field({
  label,
  error,
  trailing,
  ...props
}: TextInputProps & { label: string; error?: string; trailing?: ReactNode }) {
  const text = useThemeColor({}, 'text');
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, error ? 'danger' : 'border');
  const muted = useThemeColor({}, 'muted');

  return (
    <View style={styles.fieldWrap}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={muted}
          style={[
            styles.field,
            trailing ? styles.fieldWithTrailing : null,
            { color: text, backgroundColor: surface, borderColor: border },
          ]}
          {...props}
        />
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
      {error ? (
        <ThemedText tone="danger" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  return (
    <View style={[styles.card, { backgroundColor: surface, borderColor: border }, style]}>
      {children}
    </View>
  );
}

export function Pill({
  label,
  icon,
  tone = 'primary',
  style,
}: {
  label: string;
  icon?: IconName;
  tone?: 'primary' | 'success' | 'muted';
  /** Pills sit left by default; pass this to centre one in a column. */
  style?: StyleProp<ViewStyle>;
}) {
  const color = useThemeColor({}, tone);
  return (
    <View
      style={[styles.pill, { borderColor: color + '50', backgroundColor: color + '12' }, style]}>
      {icon ? <Ionicons name={icon} size={14} color={color} /> : null}
      <ThemedText style={[styles.pillText, { color }]}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: Space.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Space.sm,
  },
  buttonText: { fontWeight: '700' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.5 },
  fieldWrap: { gap: 6 },
  fieldLabel: { fontWeight: '600' },
  field: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: Space.md,
    // A single line still centres in the 52px; a multiline field needs it or
    // its first line sits against the top border.
    paddingVertical: 14,
    fontSize: 16,
  },
  fieldWithTrailing: { paddingRight: 52 },
  trailing: { position: 'absolute', right: 6, top: 0, bottom: 0, justifyContent: 'center' },
  error: { fontSize: 13 },
  card: { borderRadius: 18, borderWidth: 1, padding: Space.md, gap: Space.sm },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 999,
  },
  pillText: { fontSize: 12, fontWeight: '700' },
});

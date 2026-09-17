import { Text, type TextProps } from 'react-native';

import { Type } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

/** Size and weight, from the Type scale in constants/theme.ts. */
export type TextVariant = keyof typeof Type;

/** Colour tokens text is allowed to use. */
export type TextTone = 'text' | 'muted' | 'primary' | 'danger' | 'success';

export type ThemedTextProps = TextProps & {
  type?: TextVariant;
  tone?: TextTone;
  /** Escape hatch for a one-off colour. Prefer `tone`. */
  lightColor?: string;
  darkColor?: string;
};

/**
 * Text that takes its size and colour from the theme.
 *
 * Line height is left to the platform on purpose: React Native scales
 * `fontSize` with the system font-size setting but not a fixed `lineHeight`,
 * so pinning one clips text for anyone using large type.
 */
export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'body',
  tone = 'text',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, tone);

  return <Text style={[{ color }, Type[type], style]} {...rest} />;
}

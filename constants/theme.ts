/**
 * Design tokens for the app, in light and dark mode.
 *
 * Read colours through `useThemeColor` rather than importing a hex directly, so
 * a screen works in both schemes. Every key must exist in BOTH `light` and
 * `dark` — the hook's type requires it.
 */

import { Platform } from 'react-native';

const tintColorLight = '#176B5B';
const tintColorDark = '#78D8BF';

export const Colors = {
  light: {
    text: '#17211E',
    background: '#F8FAF8',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    /** Brand colour: filled buttons, links, active states */
    primary: '#176B5B',
    /** Text and icons drawn on top of `primary` */
    onPrimary: '#FFFFFF',
    /** Cards and grouped rows, to lift them off `background` */
    surface: '#FFFFFF',
    /** Secondary text: captions, timestamps, helper copy */
    muted: '#61706B',
    /** UI feedback only — errors, destructive actions */
    danger: '#A63D2E',
    /** UI feedback only — saved, confirmed */
    success: '#237653',
    border: '#DCE5E1',
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    /** Brand colour: filled buttons, links, active states */
    primary: '#78D8BF',
    /** Text and icons drawn on top of `primary` */
    onPrimary: '#0B1215',
    /** Cards and grouped rows, to lift them off `background` */
    surface: '#202825',
    /** Secondary text: captions, timestamps, helper copy */
    muted: '#9BA1A6',
    /** UI feedback only — errors, destructive actions */
    danger: '#D8806E',
    /** UI feedback only — saved, confirmed */
    success: '#7FB08C',
    border: '#2A302B',
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

/** Spacing scale. Use these instead of hard-coded numbers so screens line up. */
export const Space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/**
 * Type scale. Sizes are unscaled on purpose — React Native applies the user's
 * system font-size setting on top, which matters for an accessibility app.
 */
export const Type = {
  title: { fontSize: 22, fontWeight: '600' as const },
  heading: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15 },
  label: { fontSize: 12 },
  display: { fontSize: 34, fontWeight: '600' as const },
} as const;

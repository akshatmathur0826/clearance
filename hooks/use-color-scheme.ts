import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * The device colour scheme, narrowed to the two the theme defines.
 *
 * React Native also reports `'unspecified'` and `null`; both mean "no
 * preference", which we treat as light.
 */
export function useColorScheme(): 'light' | 'dark' {
  return useRNColorScheme() === 'dark' ? 'dark' : 'light';
}

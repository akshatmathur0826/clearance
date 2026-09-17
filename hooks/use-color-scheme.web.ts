import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Web build of `useColorScheme`.
 *
 * The page is rendered to static HTML before a browser exists, so the scheme is
 * unknown at that point. Reporting light until hydration keeps the server and
 * client markup identical; the real value takes over on the first client render.
 */
export function useColorScheme(): 'light' | 'dark' {
  const [hasHydrated, setHasHydrated] = useState(false);
  const colorScheme = useRNColorScheme();

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (!hasHydrated) {
    return 'light';
  }

  return colorScheme === 'dark' ? 'dark' : 'light';
}

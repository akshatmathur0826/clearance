import { useRef } from 'react';
import { Keyboard, type LayoutChangeEvent, Platform, type ScrollView } from 'react-native';

import { Space } from '@/constants/theme';

/**
 * Keeps a focused field in view. When the keyboard shrinks a scroll view, the
 * field being typed into can end up under its bottom edge, so it is scrolled
 * to the top once the keyboard is up. `track` goes on a View around the field.
 */
export function useRevealOnFocus() {
  const scroll = useRef<ScrollView>(null);
  const tops = useRef(new Map<string, number>());

  const track = (key: string) => (event: LayoutChangeEvent) => {
    tops.current.set(key, event.nativeEvent.layout.y);
  };

  const reveal = (key: string) => () => {
    if (Platform.OS === 'web') return;
    const scrollTo = () =>
      scroll.current?.scrollTo({
        y: Math.max(0, (tops.current.get(key) ?? 0) - Space.md),
        animated: true,
      });
    if (Keyboard.isVisible()) {
      scrollTo();
      return;
    }
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      shown.remove();
      scrollTo();
    });
  };

  return { scroll, track, reveal };
}

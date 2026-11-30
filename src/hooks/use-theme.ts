/**
 * Theme hook — returns semantic color tokens based on current color scheme.
 *
 * KickStake is a dark-first gaming app. Always use the dark theme
 * unless the user explicitly prefers light mode.
 */
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  const scheme = useColorScheme();

  return Colors.dark;
}

export type Theme = ReturnType<typeof useTheme>;

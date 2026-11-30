/**
 * Design System — Color Palette
 *
 * Primary brand colors: KickStake Red, Deep Black, White, Gold, Green
 * Full light/dark mode palette for a premium gaming UI.
 */

import { DarkTheme, DefaultTheme } from 'expo-router';

// ─── Neutral Scales ───────────────────────────────────────────

export const NEUTRAL = {
  50: '#FAFAFA',
  100: '#F5F5F5',
  200: '#EEEEEE',
  300: '#E0E0E0',
  400: '#BDBDBD',
  500: '#9E9E9E',
  600: '#757575',
  700: '#616161',
  800: '#424242',
  900: '#212121',
  950: '#121212',
} as const;

// ─── Brand Colors ─────────────────────────────────────────────

export const KICKSTAKE_RED = {
  50: '#FEF2F2',
  100: '#FEE2E2',
  200: '#FECACA',
  300: '#FCA5A5',
  400: '#F87171',
  500: '#EF4444',
  600: '#DC2626',
  700: '#B91C1C',
  800: '#991B1B',
  900: '#7F1D1D',
  950: '#450A0A',
} as const;

export const DARK_NAVY = {
  50: '#F0F4FF',
  100: '#E0E8FF',
  200: '#C7D4FF',
  300: '#A8BDFF',
  400: '#859FFF',
  500: '#5B83FF',
  600: '#3B5EFF',
  700: '#2B47C9',
  800: '#1E3A8A',
  900: '#172564',
  950: '#0F1A4A',
} as const;

export const GOLD = {
  50: '#FFFBEB',
  100: '#FFF3C4',
  200: '#FFE588',
  300: '#FFD247',
  400: '#FFC835',
  500: '#FFB300',
  600: '#E6A300',
  700: '#CC8D00',
  800: '#B37700',
  900: '#996100',
  950: '#7A4D00',
} as const;

export const GREEN = {
  50: '#ECFDF5',
  100: '#D1FAE5',
  200: '#A7F3D0',
  300: '#6EE7B7',
  400: '#34D399',
  500: '#10B981',
  600: '#059669',
  700: '#047857',
  800: '#065F46',
  900: '#064E3F',
  950: '#022F23',
} as const;

export const RED = {
  50: '#FEF2F2',
  100: '#FEE2E2',
  200: '#FECACA',
  300: '#FCA5A5',
  400: '#F87171',
  500: '#EF4444',
  600: '#DC2626',
  700: '#B91C1C',
  800: '#991B1B',
  900: '#7F1D1D',
  950: '#450A0A',
} as const;

// ─── Semantic Color Tokens ────────────────────────────────────

export interface ColorTokens {
  // Light mode
  light: {
    background: string;
    backgroundSecondary: string;
    surface: string;
    surfaceSecondary: string;
    border: string;
    borderStrong: string;
    text: string;
    textSecondary: string;
    textTertiary: string;
    primary: string;
    primaryHover: string;
    primaryPressed: string;
    accent: string;
    gold: string;
    green: string;
    red: string;
    success: string;
    warning: string;
    error: string;
    overlay: string;
    glass: string;
  };
  // Dark mode
  dark: {
    background: string;
    backgroundSecondary: string;
    surface: string;
    surfaceSecondary: string;
    border: string;
    borderStrong: string;
    text: string;
    textSecondary: string;
    textTertiary: string;
    primary: string;
    primaryHover: string;
    primaryPressed: string;
    accent: string;
    gold: string;
    green: string;
    red: string;
    success: string;
    warning: string;
    error: string;
    overlay: string;
    glass: string;
  };
}

export const colors: ColorTokens = {
  light: {
    background: '#FFFFFF',
    backgroundSecondary: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceSecondary: '#F1F5F9',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    text: '#0F172A',
    textSecondary: '#475569',
    textTertiary: '#94A3B8',
    primary: KICKSTAKE_RED[600],
    primaryHover: KICKSTAKE_RED[700],
    primaryPressed: KICKSTAKE_RED[800],
    accent: KICKSTAKE_RED[500],
    gold: GOLD[500],
    green: GREEN[500],
    red: RED[500],
    success: GREEN[500],
    warning: GOLD[500],
    error: RED[500],
    overlay: 'rgba(0, 0, 0, 0.5)',
    glass: 'rgba(255, 255, 255, 0.7)',
  },
  dark: {
    background: '#0A0A0C',
    backgroundSecondary: '#0F0F12',
    surface: '#141418',
    surfaceSecondary: '#1A1A20',
    border: '#1F1F28',
    borderStrong: '#2A2A35',
    text: '#FFFFFF',
    textSecondary: '#9CA3AF',
    textTertiary: '#6B7280',
    primary: KICKSTAKE_RED[500],
    primaryHover: KICKSTAKE_RED[400],
    primaryPressed: KICKSTAKE_RED[600],
    accent: KICKSTAKE_RED[400],
    gold: GOLD[400],
    green: GREEN[400],
    red: RED[400],
    success: GREEN[400],
    warning: GOLD[400],
    error: RED[400],
    overlay: 'rgba(0, 0, 0, 0.8)',
    glass: 'rgba(20, 20, 24, 0.6)',
  },
} as const;

// ─── Theme objects for Navigation Containers ──────────────────

export const DarkNavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.dark.background,
    card: colors.dark.surface,
    border: colors.dark.border,
    primary: colors.dark.primary,
    text: colors.dark.text,
  },
};

export const LightNavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.light.background,
    card: colors.light.surface,
    border: colors.light.border,
    primary: colors.light.primary,
    text: colors.light.text,
  },
};

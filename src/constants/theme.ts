import '@/global.css';

import { Platform } from 'react-native';

export const Brand = {
  obsidian: '#0B1120',
  navy: '#0F172A',
  slateDark: '#1E293B',
  indigo: '#4F46E5',
  indigoLight: '#6366F1',
  indigoSoft: 'rgba(79, 70, 229, 0.12)',
  emerald: '#10B981',
  emeraldDark: '#059669',
  emeraldSoft: 'rgba(16, 185, 129, 0.14)',
  amber: '#F59E0B',
  amberDark: '#D97706',
  amberSoft: 'rgba(245, 158, 11, 0.14)',
  rose: '#EF4444',
  roseDark: '#DC2626',
  roseSoft: 'rgba(239, 68, 68, 0.14)',
  sky: '#0EA5E9',
  skySoft: 'rgba(14, 165, 233, 0.14)',
  violet: '#8B5CF6',
  violetSoft: 'rgba(139, 92, 246, 0.14)',
  whatsapp: '#25D366',
} as const;

const LightPalette = {
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  background: '#F4F7FC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  backgroundElement: '#EEF2F8',
  backgroundSelected: '#E2E8F0',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  primary: '#4F46E5',
  primaryText: '#FFFFFF',
  headerBg: '#FFFFFF',
  headerText: '#0F172A',
  cardHeroBg: '#4F46E5',
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
  info: '#0284C7',
} as const;

export const Colors = {
  light: LightPalette,
  dark: LightPalette,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type AppTheme = (typeof Colors)['light'] | (typeof Colors)['dark'];

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const Shadows = {
  sm: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
    },
    android: { elevation: 2 },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
    },
  }),
  md: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
    },
    android: { elevation: 5 },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
    },
  }),
  lg: Platform.select({
    ios: {
      shadowColor: '#0B1120',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.18,
      shadowRadius: 24,
    },
    android: { elevation: 10 },
    default: {
      shadowColor: '#0B1120',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.18,
      shadowRadius: 24,
    },
  }),
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 860;

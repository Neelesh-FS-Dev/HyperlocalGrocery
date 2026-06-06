/**
 * react-native-paper theme built from our colour palette + a shared Toast
 * config.
 */
import { MD3LightTheme, configureFonts } from 'react-native-paper';
import { colors } from './colors';

export const paperTheme = {
  ...MD3LightTheme,
  fonts: configureFonts({ config: { fontFamily: 'System' } }),
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: colors.white,
    primaryContainer: colors.primaryLight,
    secondary: colors.accent,
    onSecondary: colors.white,
    background: colors.background,
    surface: colors.surface,
    error: colors.error,
    outline: colors.border,
  },
};

export type AppTheme = typeof paperTheme;

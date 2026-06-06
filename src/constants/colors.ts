/**
 * Central colour palette. Keep all colour literals here so theming stays
 * consistent across screens and the react-native-paper theme.
 */
export const colors = {
  primary: '#2E7D32',
  primaryDark: '#1B5E20',
  primaryLight: '#A5D6A7',
  accent: '#FF6F00',
  accentLight: '#FFCC80',

  background: '#F5F5F5',
  surface: '#FFFFFF',
  white: '#FFFFFF',
  black: '#000000',

  text: '#212121',
  textSecondary: '#616161',
  textMuted: '#9E9E9E',
  border: '#E0E0E0',
  divider: '#EEEEEE',

  success: '#2E7D32',
  warning: '#F9A825',
  error: '#D32F2F',
  info: '#1976D2',

  // Order status colours
  statusPlaced: '#1976D2',
  statusAccepted: '#7B1FA2',
  statusPacked: '#F9A825',
  statusOutForDelivery: '#FF6F00',
  statusDelivered: '#2E7D32',
  statusCancelled: '#D32F2F',

  ripple: 'rgba(46, 125, 50, 0.12)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  skeleton: '#E0E0E0',
  skeletonHighlight: '#F5F5F5',
} as const;

export type ColorKey = keyof typeof colors;

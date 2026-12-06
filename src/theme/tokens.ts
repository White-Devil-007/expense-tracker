/**
 * Design system tokens anchored on Sanzo Wada Combination #139:
 * - Salvia Blue (#97acc8)
 * - Deep Indigo (#051230)
 * - Neutral Gray (#b6bfc1)
 * Paired with high-contrast neutral surfaces for WCAG AA legibility.
 */
export const colors = {
  // Sanzo Wada #139 core palette
  indigo: '#051230',
  salvia: '#97acc8',
  neutralGray: '#b6bfc1',

  // Surfaces & backgrounds
  canvas: '#f5f7fa',
  surface: '#ffffff',
  surfaceMuted: '#eef2f6',
  salviaSoft: '#e5ecf4',
  indigoMuted: '#12244d',

  // Typography
  textPrimary: '#051230',
  textSecondary: '#475569',
  textMuted: '#64748b',
  textOnDark: '#ffffff',
  textOnDarkMuted: '#97acc8',

  // Borders
  border: '#dce3ea',
  borderStrong: '#b6bfc1',

  // Semantic status indicators
  danger: '#b42318',
  dangerSoft: '#fef3f2',
  warning: '#b45309',
  warningSoft: '#fffbeb',
  success: '#0f766e',
  successSoft: '#f0fdfa',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  tabular: {
    fontVariant: ['tabular-nums' as const],
  },
} as const;

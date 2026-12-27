export const colors = {
  // Brand Navy & Sky Blue palette (distinct B2B mobile identity)
  navy950: '#07162B',
  navy900: '#0B2447',
  navy800: '#133563',
  navy100: '#E8EFF8',
  navy50: '#F2F6FC',

  sky600: '#0284C7',
  sky500: '#0EA5E9',
  sky100: '#E0F2FE',
  sky50: '#F0F9FF',

  // Neutrals
  white: '#FFFFFF',
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textSubtle: '#94A3B8',

  // Semantic
  successBg: '#DCFCE7',
  successText: '#166534',
  successBorder: '#86EFAC',

  warningBg: '#FEF3C7',
  warningText: '#92400E',
  warningBorder: '#FDE68A',

  infoBg: '#E0F2FE',
  infoText: '#075985',
  infoBorder: '#BAE6FD',

  dangerBg: '#FEE2E2',
  dangerText: '#991B1B',
  dangerBorder: '#FCA5A5',
  dangerSolid: '#DC2626',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800' as const, letterSpacing: -0.5 },
  h1: { fontSize: 24, lineHeight: 30, fontWeight: '800' as const, letterSpacing: -0.3 },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '700' as const },
  h3: { fontSize: 17, lineHeight: 23, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  label: { fontSize: 11, lineHeight: 15, fontWeight: '700' as const, letterSpacing: 0.7 },
} as const;

export const shadows = {
  card: {
    shadowColor: '#07162B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#07162B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },
} as const;

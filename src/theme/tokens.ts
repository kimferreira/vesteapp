export const colors = {
  background: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceSoft: '#F4EDE7',
  surfaceTint: '#F9EFF1',
  plum: '#4A2343',
  plumDark: '#34182F',
  plumSoft: '#6E375F',
  plumFaint: '#EAE0E7',
  rose: '#F3D7DE',
  roseStrong: '#E3A3B6',
  ink: '#2B212A',
  muted: '#7A6875',
  border: '#EDE4DF',
  white: '#FFFFFF',
  success: '#6D8F74',
  warning: '#C78A5B',
  shadow: '#4A2343',
} as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const shadows = {
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  fab: {
    shadowColor: colors.plum,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;

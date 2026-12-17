// Shape, type and layout tokens from the design guide and the clickable prototype.
export const radii = {
  pill: 999,
  card: 18,
  input: 14,
  stat: 16,
  photo: 16,
  hero: 20,
  detailPhoto: 22,
  sheet: 22,
  band: 24,
} as const;

// One font family per weight: React Native cannot pick a weight inside one custom family.
export const fontFamilies = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
  800: 'Inter_800ExtraBold',
} as const;

export type FontWeight = keyof typeof fontFamilies;

// The layout switches at 760 px (phone below, web above) and widens again at 1040 px.
export const breakpoints = { web: 760, wide: 1040 } as const;

// The prototype scales the whole app with CSS zoom: 0.92 on phones, 1 on web, 1.12 when wide.
export const zoomFor = { phone: 0.92, web: 1, wide: 1.12 } as const;

export const layout = {
  maxWidth: 1160,
  maxWidthWide: 1240,
  column: 620,
  padPhone: 16,
  padWeb: 32,
  headerWeb: 66,
} as const;

export const shadows = {
  cardHover: '0 10px 28px rgba(20,38,28,.10)',
  circle: '0 2px 10px rgba(20,38,28,.10)',
  dialog: '0 24px 60px rgba(0,0,0,.25)',
  arrow: '0 6px 18px rgba(0,0,0,.28)',
} as const;

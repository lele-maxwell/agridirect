// AgriDirect colours (docs/product/product-and-design.md, "Design guide"), checked against the
// clickable prototype. Dark green + white/grey, minimal colour: no colourful icon tiles.
export const colors = {
  primary: '#14532D',
  primaryHover: '#0F3F22',
  primaryLight: '#DCFCE7',
  primaryLightText: '#166534',
  onDark: '#BBF7D0', // small text on the dark green band
  background: '#F6F8F7',
  white: '#FFFFFF',
  text: '#14261C',
  textSecondary: '#3F4F45',
  muted: '#56665C',
  border: '#E4EAE6',
  inputBorder: '#D5DED8',
  divider: '#EEF2EF',
  softFill: '#F1F4F2',
  placeholder: '#E9EEEA',
  dashed: '#C9D6CE',
  danger: '#A2321F',
  dangerBorder: '#E2B5AC',
  warning: '#8A5A00',
  verified: '#16A34A',
  whatsapp: '#1FA855',
  online: '#22C55E',
  offline: '#9AA8A0',
  inactiveIcon: '#6A7A70',
  infoBg: '#E7EEF8',
  infoText: '#2C4F86',
  footer: '#14261C',
  footerText: '#C9D6CE',
  footerBrand: '#4ADE80',
} as const;

export type ColorName = keyof typeof colors;

import Svg, { Path } from 'react-native-svg';

import { colors } from '../theme/colors';
import { iconPaths, verifiedStar, verifiedTick } from './iconPaths';

// Icons the prototype draws inline, next to the shared set in iconPaths.ts.
const extraPaths = {
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  cart: 'M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2M7.7 20a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M15.7 20a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0',
  wifi: 'M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  globe: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM8.5 13a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronRight: 'M9 5l7 7-7 7',
  chevronDown: 'M6 9l6 6 6-6',
  filter: 'M4 6h16M7 12h10M10 18h4',
  call: 'M5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.3 5.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  // A shop front with a scalloped awning: the sellers' Market.
  store:
    'M7 3h10l2.5 5.5h-15zM4.5 8.5V10a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 0 5 0a2.5 2.5 0 0 0 5 0V8.5M6 12.2V20M18 12.2V20M9 20v-6h3v6M14.5 14h2.5v3h-2.5zM3 20.5h18',
  leaf: 'M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7',
} as const;

const allPaths: Record<string, string> = { ...iconPaths, ...extraPaths };
export type AnyIconName = keyof typeof iconPaths | keyof typeof extraPaths;

interface IconProps {
  name: AnyIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  slash?: string; // wifi only: colour of the "offline" slash
}

// A 24x24 line icon: dark by default, 2 px stroke, no coloured background.
export function Icon({ name, size = 18, color = colors.text, strokeWidth = 2, slash }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={allPaths[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {slash ? <Path d="M3 3l18 18" stroke={slash} strokeWidth={strokeWidth} strokeLinecap="round" /> : null}
    </Svg>
  );
}

// The WhatsApp mark used on the green WhatsApp buttons.
export function WhatsAppIcon({ size = 22, color = colors.white }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M9.2 7.8c.3-.3.7-.3.9 0l1 1.4c.2.3.2.6 0 .9l-.5.6c.5 1 1.4 1.9 2.5 2.5l.6-.5c.3-.2.6-.2.9 0l1.4 1c.3.2.3.6 0 .9l-.6.7c-.5.5-1.3.6-2 .3-2-.9-3.6-2.5-4.5-4.5-.3-.7-.2-1.5.3-2z"
        fill={color}
      />
    </Svg>
  );
}

// The green seal with a white tick that marks a checked seller.
export function VerifiedTick({ size = 14 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel="Verified" role="img">
      <Path
        d={verifiedStar}
        fill={colors.verified}
        stroke={colors.verified}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d={verifiedTick}
        fill="none"
        stroke={colors.white}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

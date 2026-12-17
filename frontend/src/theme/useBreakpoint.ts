import { useWindowDimensions } from 'react-native';

import { breakpoints, zoomFor } from './tokens';

export type Breakpoint = 'phone' | 'web' | 'wide';

export function breakpointFor(width: number): Breakpoint {
  if (width >= breakpoints.wide) return 'wide';
  if (width >= breakpoints.web) return 'web';
  return 'phone';
}

// Which layout to use: phone below 760 px, web from 760 px, wide from 1040 px.
export function useBreakpoint() {
  const { width } = useWindowDimensions();
  const bp = breakpointFor(width);
  return {
    width,
    bp,
    isPhone: bp === 'phone',
    isWeb: bp !== 'phone', // 760 px and wider
    isWide: bp === 'wide',
    zoom: zoomFor[bp],
  };
}

import Svg, { Polyline } from 'react-native-svg';

import { colors } from '../../theme/colors';

// A small line of the last published prices: green when the price rose over the period, red when it
// fell, grey when it did not move. Nothing to draw with fewer than two prices.
export function Sparkline({
  points,
  width = 92,
  height = 28,
}: {
  points: number[];
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;
  const lo = Math.min(...points);
  const span = Math.max(...points) - lo || 1;
  const pad = 3;
  const line = points
    .map((p, i) => {
      const x = pad + (i * (width - 2 * pad)) / (points.length - 1);
      const y = height - pad - ((p - lo) * (height - 2 * pad)) / span;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const first = points[0];
  const last = points[points.length - 1];
  const ink = last > first ? colors.primaryLightText : last < first ? colors.danger : colors.muted;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Polyline
        points={line}
        fill="none"
        stroke={ink}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

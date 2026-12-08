import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { LOWER_EIGHTHS } from './internal.js';

export interface SparklineProps {
  data: readonly number[];
  /** Cells wide. Default: one cell per point. When narrower, the most recent points are shown. */
  width?: number | undefined;
  /** Rows tall (each row adds eight levels). Default 1. */
  height?: number | undefined;
  /** Scale bounds. Default: the data's min (or 0 if all positive... see `zero`) and max. */
  min?: number | undefined;
  max?: number | undefined;
  /** Start the scale at 0 instead of the data minimum. Default false. */
  zero?: boolean | undefined;
  color?: ColorValue | undefined;
  /** Colour of the last point (highlight the current value). Default: `color`. */
  lastColor?: ColorValue | undefined;
  bg?: ColorValue | undefined;
}

/** A tiny inline trend chart drawn with ▁▂▃▄▅▆▇█. */
export function Sparkline({ data, width, height = 1, min, max, zero = false, color = 'textSecondary', lastColor, bg }: SparklineProps): ReactNode {
  const points = width !== undefined && data.length > width ? data.slice(data.length - width) : data;
  const finite = points.filter((n) => Number.isFinite(n));
  const lo = min ?? (zero ? Math.min(0, ...finite) : Math.min(...finite));
  const hi = max ?? Math.max(...finite);
  const range = hi - lo;
  const levels = height * 8;
  // Level of each point: at least 1 so the minimum still shows as ▁.
  const level = points.map((n) => (Number.isFinite(n) ? (range === 0 ? Math.ceil(levels / 2) : Math.max(1, Math.round(((n - lo) / range) * levels))) : 0));
  const pad = width !== undefined ? Math.max(0, width - points.length) : 0;
  const lines: ReactNode[] = [];
  for (let row = height - 1; row >= 0; row--) {
    const base = row * 8;
    const glyph = (l: number): string => LOWER_EIGHTHS[Math.max(0, Math.min(8, l - base))] as string;
    const body = level.slice(0, -1).map(glyph).join('');
    const last = level.length > 0 ? glyph(level[level.length - 1] as number) : '';
    lines.push(
      <Text key={row} wrap="truncate">
        {' '.repeat(pad)}
        {body}
        <Text color={lastColor ?? color}>{last}</Text>
      </Text>,
    );
  }
  return (
    <Box flexDirection="column" flexShrink={0} color={color} bg={bg}>
      {lines}
    </Box>
  );
}

import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { useInterval, useReducedMotion } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';

export interface SkeletonProps {
  /** Block width (cells or %). Default `100%`. */
  width?: number | `${number}%` | undefined;
  /** Block height in rows. Default 1. */
  height?: number | undefined;
  /** Draw N text lines instead of one block (the last one shorter). */
  lines?: number | undefined;
  /** Blank rows between lines. Default 1. */
  gap?: number | undefined;
  /** Gently pulse between two greys. Default false (YBZ: motion only when it helps). Still under reduced motion. */
  animated?: boolean | undefined;
  color?: ColorValue | undefined;
  /** The second pulse colour. */
  pulseColor?: ColorValue | undefined;
}

/** Placeholder blocks shown where content is about to load. */
export function Skeleton({ width = '100%', height = 1, lines, gap = 1, animated = false, color = 'active', pulseColor = 'hover' }: SkeletonProps): ReactNode {
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  useInterval(
    () => {
      setOn((v) => !v);
    },
    animated && !reduced ? 700 : null,
  );
  const bg = on && animated && !reduced ? pulseColor : color;
  if (lines === undefined) return <Box width={width} height={height} flexShrink={0} bg={bg} />;
  return (
    <Box flexDirection="column" width={width} rowGap={gap} flexShrink={0}>
      {Array.from({ length: lines }, (_, i) => (
        <Box key={i} height={1} width={i === lines - 1 && lines > 1 ? '60%' : '100%'} bg={bg} />
      ))}
    </Box>
  );
}

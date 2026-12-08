import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useInterval, useReducedMotion } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';

/** Built-in spinner frames and their default interval (ms). */
export const SPINNERS = {
  dots: { frames: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'], interval: 80 },
  line: { frames: ['-', '\\', '|', '/'], interval: 100 },
  arc: { frames: ['◜', '◠', '◝', '◞', '◡', '◟'], interval: 100 },
  circle: { frames: ['◐', '◓', '◑', '◒'], interval: 120 },
  bounce: { frames: ['⠁', '⠂', '⠄', '⡀', '⢀', '⠠', '⠐', '⠈'], interval: 100 },
  blocks: { frames: ['▖', '▘', '▝', '▗'], interval: 120 },
  bar: { frames: ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█', '▇', '▆', '▅', '▄', '▃', '▂'], interval: 80 },
  pulse: { frames: ['·', '•', '●', '•'], interval: 160 },
  /** The classic terminal baton, `| / - \`. */
  classic: { frames: ['|', '/', '-', '\\'], interval: 110 },
  /** A bracketed bar bouncing end to end, `[=   ]`. */
  scanner: { frames: ['[=   ]', '[ =  ]', '[  = ]', '[   =]', '[  = ]', '[ =  ]'], interval: 110 },
  /** Dots filling up, as a terminal waits: `.  ` `.. ` `...`. */
  ellipsis: { frames: ['   ', '.  ', '.. ', '...'], interval: 300 },
} as const satisfies Record<string, { frames: readonly string[]; interval: number }>;

export type SpinnerVariant = keyof typeof SPINNERS;

export interface SpinnerProps {
  /**
   * Default `blocks`, the retro quadrant scan (`▖▘▝▗`). Also `classic`
   * (`|/-\\`), `scanner` (`[=   ]`), `ellipsis`, `line`, `dots`, `arc`,
   * `circle`, `bounce`, `bar`, `pulse`.
   */
  variant?: SpinnerVariant | undefined;
  /** Custom frames (override `variant`). */
  frames?: readonly string[] | undefined;
  /** Milliseconds per frame. Default: the variant's. */
  interval?: number | undefined;
  /** Text after the spinner. YBZ: name the thing (`Loading rates…`). */
  label?: ReactNode | undefined;
  /** Stop animating (shows the first frame). Always still under reduced motion. */
  paused?: boolean | undefined;
  color?: ColorValue | undefined;
  labelColor?: ColorValue | undefined;
}

/**
 * An animated activity indicator on the app clock. Under reduced motion (or
 * `paused`) it holds its first frame; the label still says what is happening.
 */
export function Spinner({ variant = 'blocks', frames, interval, label, paused = false, color = 'text', labelColor = 'textMuted' }: SpinnerProps): ReactNode {
  const reduced = useReducedMotion();
  const set = frames ?? SPINNERS[variant].frames;
  const ms = interval ?? SPINNERS[variant].interval;
  const [frame, setFrame] = useState(0);
  useInterval(
    () => {
      setFrame((f) => (f + 1) % set.length);
    },
    paused || reduced || set.length < 2 ? null : Math.max(1, ms),
  );
  return (
    <Box columnGap={1} flexShrink={0}>
      <Text color={color}>{set[frame % set.length] ?? ''}</Text>
      {label === undefined ? null : typeof label === 'string' ? <Text color={labelColor}>{label}</Text> : label}
    </Box>
  );
}

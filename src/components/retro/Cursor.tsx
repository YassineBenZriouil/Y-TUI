import { useState, type ReactNode } from 'react';
import { Text } from '../../primitives/Text.js';
import { useInterval, useReducedMotion } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';

/** Cursor glyphs: a full block, a left half block (bar) or an underscore. */
export const CURSOR_SHAPES = {
  block: '█',
  bar: '▌',
  underline: '_',
} as const;

export type CursorShape = keyof typeof CURSOR_SHAPES;

export interface CursorProps {
  /** Default `block`. */
  shape?: CursorShape | undefined;
  /** A custom glyph (one cell wide); overrides `shape`. */
  char?: string | undefined;
  /** Blink. Default true; always steady under reduced motion. */
  blink?: boolean | undefined;
  /** Milliseconds per on/off phase. Default 530 (the classic terminal rate). */
  interval?: number | undefined;
  /** Default: inherited from the surrounding text. */
  color?: ColorValue | undefined;
}

/**
 * A blinking text cursor, the retro computer's heartbeat. It renders as an
 * inline-capable `<Text>`, so it can sit at the end of a line inside a row
 * `Box`. While off it keeps its cell (a space), so nothing shifts.
 */
export function Cursor({ shape = 'block', char, blink = true, interval = 530, color }: CursorProps): ReactNode {
  const reduced = useReducedMotion();
  const animate = blink && !reduced;
  const [on, setOn] = useState(true);
  useInterval(
    () => {
      setOn((v) => !v);
    },
    animate ? Math.max(1, interval) : null,
  );
  const glyph = char ?? CURSOR_SHAPES[shape];
  return <Text color={color}>{!animate || on ? glyph : ' '}</Text>;
}

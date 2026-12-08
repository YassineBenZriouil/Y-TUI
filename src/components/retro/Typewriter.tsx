import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Text } from '../../primitives/Text.js';
import { graphemes } from '../../core/width.js';
import type { TextWrap } from '../../core/text-layout.js';
import { useInterval, useReducedMotion, useTimeout } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';
import { Cursor, type CursorShape } from './Cursor.js';

export interface TypewriterProps {
  /** The text to type out. `\n` breaks lines. */
  text: string;
  /** Milliseconds per character. Default 35. */
  speed?: number | undefined;
  /** Wait before the first character, in ms. Default 0. */
  delay?: number | undefined;
  /** Show the whole text at once (also the case under reduced motion). Default false. */
  instant?: boolean | undefined;
  /**
   * Show a cursor after the typed text: `true` (a block), a shape, or
   * `false`. `'typing'` shows it only while typing. Default `'typing'`.
   */
  cursor?: boolean | CursorShape | 'typing' | undefined;
  /** Called once when the whole text is shown (immediately when instant or under reduced motion). */
  onDone?: (() => void) | undefined;
  /** Text colour. Default: inherited. */
  color?: ColorValue | undefined;
  /** Cursor colour. Default: the text colour. */
  cursorColor?: ColorValue | undefined;
  bold?: boolean | undefined;
  dim?: boolean | undefined;
  /** Default `wrap`. */
  wrap?: TextWrap | undefined;
}

/**
 * Types text out one character (grapheme) at a time on the app clock, like
 * an old terminal printing a reply. Changing `text` starts over.
 *
 * ```tsx
 * <Typewriter text="> LOADING MODULES…" onDone={next} />
 * ```
 */
export function Typewriter({
  text,
  speed = 35,
  delay = 0,
  instant = false,
  cursor = 'typing',
  onDone,
  color,
  cursorColor,
  bold,
  dim,
  wrap = 'wrap',
}: TypewriterProps): ReactNode {
  const reduced = useReducedMotion();
  const chars = useMemo(() => graphemes(text), [text]);
  const total = chars.length;
  const immediate = instant || reduced;

  // `count` belongs to the text it was typed for; a new text starts at 0.
  const [state, setState] = useState({ text, count: 0, started: delay <= 0 });
  const current = state.text === text ? state : { text, count: 0, started: delay <= 0 };
  const count = immediate ? total : Math.min(total, current.count);
  const done = count >= total;

  useTimeout(
    () => {
      setState((s) => (s.text === text ? { ...s, started: true } : { text, count: 0, started: true }));
    },
    immediate || current.started ? null : delay,
  );
  useInterval(
    () => {
      setState((s) => (s.text === text ? { ...s, count: s.count + 1 } : { text, count: 1, started: true }));
    },
    immediate || done || !current.started ? null : Math.max(1, speed),
  );

  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const firedFor = useRef<string | null>(null);
  useEffect(() => {
    if (done && firedFor.current !== text) {
      firedFor.current = text;
      doneRef.current?.();
    }
  }, [done, text]);

  const showCursor = cursor === 'typing' ? !done : cursor !== false;
  const shape: CursorShape = typeof cursor === 'string' && cursor !== 'typing' ? cursor : 'block';
  return (
    <Text wrap={wrap} color={color} bold={bold} dim={dim}>
      {chars.slice(0, count).join('')}
      {showCursor ? <Cursor shape={shape} blink={done} color={cursorColor ?? color} /> : null}
    </Text>
  );
}

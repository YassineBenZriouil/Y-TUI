import { useMemo, useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { graphemes, stringWidth } from '../../core/width.js';
import { useInterval, useReducedMotion } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';

export interface MarqueeProps {
  /** The message to scroll. */
  text: string;
  /** Visible width in cells. */
  width: number;
  /** Milliseconds per one-cell step. Default 120. */
  speed?: number | undefined;
  /** Separator between repeats. Default `   ·   `. */
  separator?: string | undefined;
  /** Stop scrolling (shows the start). Always still under reduced motion. Default false. */
  paused?: boolean | undefined;
  /** Default: inherited. */
  color?: ColorValue | undefined;
  bold?: boolean | undefined;
  dim?: boolean | undefined;
}

/** Slice `cells` columns starting at column `from` of a list of graphemes (wide characters are kept whole or dropped). */
function cellWindow(chars: readonly string[], widths: readonly number[], from: number, cells: number): string {
  const total = widths.reduce((a, b) => a + b, 0);
  if (total === 0) return '';
  let out = '';
  let used = 0;
  let col = 0;
  let i = 0;
  // Find the grapheme that contains column `from`.
  const start = ((from % total) + total) % total;
  while (col + (widths[i] ?? 1) <= start) {
    col += widths[i] ?? 1;
    i = (i + 1) % chars.length;
  }
  if (col < start) {
    // Started inside a wide character: pad instead.
    out += ' ';
    used += 1;
    i = (i + 1) % chars.length;
  }
  while (used < cells) {
    const w = widths[i] ?? 1;
    if (used + w > cells) {
      out += ' '.repeat(cells - used);
      break;
    }
    out += chars[i] ?? '';
    used += w;
    i = (i + 1) % chars.length;
  }
  return out;
}

/**
 * A one-line ticker that scrolls its message right to left on the app clock,
 * like a status line on an old terminal. Text that fits is not scrolled.
 * Under reduced motion it stays still and truncates with an ellipsis.
 */
export function Marquee({ text, width, speed = 120, separator = '   ·   ', paused = false, color, bold, dim }: MarqueeProps): ReactNode {
  const reduced = useReducedMotion();
  const cells = Math.max(0, Math.floor(width));
  const fits = stringWidth(text) <= cells;
  const still = reduced || paused || fits;
  const loop = useMemo(() => {
    const chars = graphemes(text + separator);
    return { chars, widths: chars.map((c) => stringWidth(c)) };
  }, [text, separator]);
  const [offset, setOffset] = useState(0);
  useInterval(
    () => {
      setOffset((o) => o + 1);
    },
    still ? null : Math.max(1, speed),
  );
  if (still) {
    return (
      <Box width={cells} flexShrink={0} overflow="hidden">
        <Text color={color} bold={bold} dim={dim} wrap="truncate">
          {text}
        </Text>
      </Box>
    );
  }
  return (
    <Text color={color} bold={bold} dim={dim} wrap="truncate">
      {cellWindow(loop.chars, loop.widths, offset, cells)}
    </Text>
  );
}

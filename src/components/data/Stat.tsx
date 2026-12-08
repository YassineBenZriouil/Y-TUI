import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { Sparkline } from './Sparkline.js';
import { formatNumber } from './internal.js';

// 3×5 pixel font for numbers, drawn with half blocks into 3 rows.
const FONT: Record<string, readonly string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '..#', '..#'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  '.': ['.', '.', '.', '.', '#'],
  ',': ['.', '.', '.', '#', '#'],
  ':': ['.', '#', '.', '#', '.'],
  '%': ['#.#', '..#', '.#.', '#..', '#.#'],
  '-': ['...', '...', '###', '...', '...'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  ' ': ['..', '..', '..', '..', '..'],
};

/** Render `text` in the 3-row block font, or null if a character is not in it. */
export function bigDigits(text: string): string[] | null {
  const rows = ['', '', ''];
  const chars = Array.from(text);
  for (let c = 0; c < chars.length; c++) {
    const glyph = FONT[chars[c] as string];
    if (!glyph) return null;
    const w = (glyph[0] as string).length;
    for (let r = 0; r < 3; r++) {
      const topRow = glyph[r * 2] as string;
      const bottomRow = glyph[r * 2 + 1] ?? '.'.repeat(w);
      let line = '';
      for (let x = 0; x < w; x++) {
        const t = topRow[x] === '#';
        const b = bottomRow[x] === '#';
        line += t && b ? '█' : t ? '▀' : b ? '▄' : ' ';
      }
      rows[r] = (rows[r] as string) + line + (c < chars.length - 1 ? ' ' : '');
    }
  }
  return rows;
}

export interface StatProps {
  /** Micro-label above the value (shown uppercase). */
  label: string;
  value: number | string;
  /** Unit after the value, in small text: `ms`, `GB`. */
  unit?: string | undefined;
  /** `lg` draws the number in a 3-row block font. Default `lg`. */
  size?: 'sm' | 'md' | 'lg' | undefined;
  /** Change since last period; numbers get ▲ / ▼ and a sign. */
  delta?: number | string | undefined;
  /** Text after the delta: `vs last week`. */
  deltaLabel?: string | undefined;
  /** Paint the delta as an error (YBZ: red only for something that needs action). */
  deltaDanger?: boolean | undefined;
  /** A trend line under the value. */
  trend?: readonly number[] | undefined;
  formatValue?: ((value: number) => string) | undefined;
  width?: number | `${number}%` | undefined;
  labelColor?: ColorValue | undefined;
  valueColor?: ColorValue | undefined;
  unitColor?: ColorValue | undefined;
  deltaColor?: ColorValue | undefined;
  trendColor?: ColorValue | undefined;
}

/** A key number: micro-label, big value, optional delta and trend sparkline. */
export function Stat({
  label,
  value,
  unit,
  size = 'lg',
  delta,
  deltaLabel,
  deltaDanger = false,
  trend,
  formatValue = (n) => formatNumber(n),
  width,
  labelColor = 'textMuted',
  valueColor = 'text',
  unitColor = 'textMuted',
  deltaColor,
  trendColor = 'textSecondary',
}: StatProps): ReactNode {
  const text = typeof value === 'number' ? formatValue(value) : value;
  const big = size === 'lg' ? bigDigits(text) : null;
  let deltaText: string | undefined;
  if (typeof delta === 'number') deltaText = `${delta > 0 ? '▲ +' : delta < 0 ? '▼ −' : '■ '}${formatNumber(Math.abs(delta))}`;
  else if (delta !== undefined) deltaText = delta;
  const dColor = deltaColor ?? (deltaDanger ? 'dangerText' : 'textSecondary');
  return (
    <Box flexDirection="column" width={width} flexShrink={0}>
      <Text color={labelColor} bold>
        {label.toUpperCase()}
      </Text>
      {big ? (
        <Box alignItems="flex-end" columnGap={1}>
          <Box flexDirection="column">
            {big.map((line, i) => (
              <Text key={i} color={valueColor}>
                {line}
              </Text>
            ))}
          </Box>
          {unit !== undefined ? <Text color={unitColor}>{unit}</Text> : null}
        </Box>
      ) : (
        <Text>
          <Text color={valueColor} bold>
            {text}
          </Text>
          {unit !== undefined ? <Text color={unitColor}>{' ' + unit}</Text> : null}
        </Text>
      )}
      {deltaText !== undefined ? (
        <Text>
          <Text color={dColor} bold={deltaDanger}>
            {deltaText}
          </Text>
          {deltaLabel !== undefined ? <Text color={labelColor}>{' ' + deltaLabel}</Text> : null}
        </Text>
      ) : null}
      {trend && trend.length > 0 ? <Sparkline data={trend} color={trendColor} lastColor={valueColor} /> : null}
    </Box>
  );
}

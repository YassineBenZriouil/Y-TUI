import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { stringWidth } from '../../core/width.js';
import type { ColorValue } from '../../theme/theme.js';
import { formatNumber, renderSpans, type Span } from './internal.js';

export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'dashdot';

export interface LineSeries {
  name: string;
  data: readonly number[];
  /** Default: the YBZ series ramp (text, textSecondary, textMuted, textGhost). */
  color?: ColorValue | undefined;
  /** Default: the YBZ ramp (solid, dashed, dotted, dash-dot). Two cues, never one. */
  lineStyle?: LineStyle | undefined;
}

export interface LineChartProps {
  series: readonly LineSeries[];
  /** Plot width in cells (2 braille dots each). Default 40. */
  width?: number | undefined;
  /** Plot height in rows (4 braille dots each). Default 10. */
  height?: number | undefined;
  /** Y scale. Default: data min / max. */
  min?: number | undefined;
  max?: number | undefined;
  /** Include 0 in the Y scale. Default false. */
  zero?: boolean | undefined;
  /** Labels along the X axis, spread evenly (first, last and as many between as fit). */
  xLabels?: readonly string[] | undefined;
  /** Number of Y ticks. Default 3. */
  yTicks?: number | undefined;
  formatY?: ((value: number) => string) | undefined;
  /** Draw the axes and tick labels. Default true. */
  axes?: boolean | undefined;
  /** Name each series at the end of its line. Default true when there is more than one series. */
  directLabels?: boolean | undefined;
  title?: string | undefined;
  axisColor?: ColorValue | undefined;
  labelColor?: ColorValue | undefined;
}

const RAMP: readonly ColorValue[] = ['text', 'textSecondary', 'textMuted', 'textGhost'];
const STYLES: readonly LineStyle[] = ['solid', 'dashed', 'dotted', 'dashdot'];
const PATTERN: Record<LineStyle, readonly boolean[]> = {
  solid: [true],
  dashed: [true, true, true, false, false],
  dotted: [true, false],
  dashdot: [true, true, true, true, false, false, true, false, false],
};
const BRAILLE = [
  [0x01, 0x02, 0x04, 0x40],
  [0x08, 0x10, 0x20, 0x80],
] as const;

/** A line chart drawn with braille dots (2×4 per cell), with axes and direct labels. */
export function LineChart({
  series,
  width = 40,
  height = 10,
  min,
  max,
  zero = false,
  xLabels,
  yTicks = 3,
  formatY = (n) => formatNumber(n, 1),
  axes = true,
  directLabels,
  title,
  axisColor = 'textGhost',
  labelColor = 'textMuted',
}: LineChartProps): ReactNode {
  const all = series.flatMap((s) => s.data.filter((n) => Number.isFinite(n)));
  let lo = min ?? (all.length ? Math.min(...all) : 0);
  let hi = max ?? (all.length ? Math.max(...all) : 1);
  if (zero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (hi === lo) hi = lo + 1;
  const W = width * 2;
  const H = height * 4;
  const bits = new Uint8Array(width * height);
  const owner = new Int16Array(width * height).fill(-1);
  const ends: { row: number; index: number }[] = [];

  series.forEach((s, si) => {
    const pattern = PATTERN[s.lineStyle ?? STYLES[si % STYLES.length] ?? 'solid'];
    const n = s.data.length;
    const toX = (i: number): number => (n <= 1 ? 0 : Math.round((i / (n - 1)) * (W - 1)));
    const toY = (v: number): number => Math.round((1 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (H - 1));
    let step = 0;
    const plot = (x: number, y: number): void => {
      const on = pattern[step % pattern.length] ?? true;
      step++;
      if (!on) return;
      const cx = x >> 1;
      const cy = y >> 2;
      const idx = cy * width + cx;
      bits[idx] = (bits[idx] as number) | ((BRAILLE[x & 1] as readonly number[])[y & 3] as number);
      const o = owner[idx] as number;
      if (o === -1 || si < o) owner[idx] = si;
    };
    let prev: [number, number] | null = null;
    for (let i = 0; i < n; i++) {
      const v = s.data[i] as number;
      if (!Number.isFinite(v)) {
        prev = null;
        continue;
      }
      const p: [number, number] = [toX(i), toY(v)];
      if (prev === null) plot(p[0], p[1]);
      else {
        // Bresenham from prev to p (prev already drawn).
        let [x0, y0] = prev;
        const [x1, y1] = p;
        const dx = Math.abs(x1 - x0);
        const dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        while (x0 !== x1 || y0 !== y1) {
          const e2 = 2 * err;
          if (e2 >= dy) {
            err += dy;
            x0 += sx;
          }
          if (e2 <= dx) {
            err += dx;
            y0 += sy;
          }
          plot(x0, y0);
        }
      }
      prev = p;
    }
    if (prev !== null) ends.push({ row: prev[1] >> 2, index: si });
  });

  const colorOf = (si: number): ColorValue => series[si]?.color ?? RAMP[si % RAMP.length] ?? 'text';

  // Direct labels at line ends, nudged apart when they collide.
  const showLabels = directLabels ?? series.length > 1;
  const labelRows = new Map<number, number>();
  if (showLabels) {
    for (const e of [...ends].sort((a, b) => a.row - b.row)) {
      let r = e.row;
      while (labelRows.has(r) && r < height - 1) r++;
      while (labelRows.has(r) && r > 0) r--;
      if (!labelRows.has(r)) labelRows.set(r, e.index);
    }
  }
  const labelW = showLabels ? Math.max(0, ...series.map((s) => stringWidth(s.name))) + 1 : 0;

  // Y tick rows and labels.
  const ticks = new Map<number, string>();
  if (axes && yTicks > 0) {
    const count = Math.max(2, yTicks);
    for (let k = 0; k < count; k++) {
      const row = Math.round((k / (count - 1)) * (height - 1));
      ticks.set(row, formatY(hi - ((row * 4 + 1.5) / (H - 1)) * (hi - lo)));
    }
    ticks.set(0, formatY(hi));
    ticks.set(height - 1, formatY(lo));
  }
  const yW = axes ? Math.max(0, ...[...ticks.values()].map(stringWidth)) : 0;

  const lines: ReactNode[] = [];
  for (let row = 0; row < height; row++) {
    const spans: Span[] = [];
    if (axes) {
      const t = ticks.get(row);
      spans.push({ text: (t ?? '').padStart(yW) + ' ', color: labelColor });
      spans.push({ text: t !== undefined ? '┤' : '│', color: axisColor });
    }
    for (let x = 0; x < width; x++) {
      const idx = row * width + x;
      const b = bits[idx] as number;
      spans.push(b === 0 ? { text: ' ', color: undefined } : { text: String.fromCharCode(0x2800 + b), color: colorOf(owner[idx] as number) });
    }
    if (showLabels) {
      const si = labelRows.get(row);
      const name = si === undefined ? '' : (series[si]?.name ?? '');
      spans.push({ text: ' ' + name.padEnd(labelW - 1), color: si === undefined ? undefined : si >= 3 ? labelColor : colorOf(si) });
    }
    lines.push(
      <Text key={row} wrap="truncate">
        {renderSpans(spans)}
      </Text>,
    );
  }
  if (axes) {
    lines.push(
      <Text key="x-axis" wrap="truncate">
        <Text>{' '.repeat(yW + 1)}</Text>
        <Text color={axisColor}>{'└' + '─'.repeat(width)}</Text>
      </Text>,
    );
    if (xLabels && xLabels.length > 0) {
      const row = new Array<string>(width + 1).fill(' ');
      const n = xLabels.length;
      let lastEnd = -1;
      for (let i = 0; i < n; i++) {
        const label = xLabels[i] as string;
        const lw = stringWidth(label);
        const center = n === 1 ? 0 : Math.round((i / (n - 1)) * width);
        const start = Math.max(0, Math.min(width + 1 - lw, center - Math.floor(lw / 2)));
        if (lastEnd >= 0 && start <= lastEnd + 1) continue;
        for (let k = 0; k < lw; k++) row[start + k] = k === 0 ? label : '';
        lastEnd = start + lw - 1;
      }
      lines.push(
        <Text key="x-labels" color={labelColor} wrap="truncate">
          {' '.repeat(yW + 1) + row.join('')}
        </Text>,
      );
    }
  }
  return (
    <Box flexDirection="column" flexShrink={0}>
      {title !== undefined ? (
        <Text color={labelColor} bold>
          {title.toUpperCase()}
        </Text>
      ) : null}
      {lines}
    </Box>
  );
}

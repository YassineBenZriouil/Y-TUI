import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { stringWidth } from '../../core/width.js';
import type { ColorValue } from '../../theme/theme.js';
import { LEFT_EIGHTHS, LOWER_EIGHTHS, formatNumber } from './internal.js';

export interface BarChartItem {
  label: string;
  value: number;
  /** Bar colour for this item. */
  color?: ColorValue | undefined;
}

export interface BarChartProps {
  data: readonly BarChartItem[];
  /** Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical' | undefined;
  /** Horizontal: cells for the bar track. Default 30. */
  barLength?: number | undefined;
  /** Vertical: chart height in rows (bars only). Default 8. */
  height?: number | undefined;
  /** Vertical: cells per bar. Default 3. */
  barWidth?: number | undefined;
  /**
   * Cells between bars (vertical) or blank rows between bars (horizontal). Default 1 for both,
   * so horizontal bars read as separate bars instead of a staircase. `0` packs them.
   */
  gap?: number | undefined;
  /** Pack horizontal bars with no blank rows between them (same as `gap={0}`). Default false. */
  compact?: boolean | undefined;
  /** Scale maximum. Default: the largest value. */
  max?: number | undefined;
  /** Print the value next to (or above) each bar. Default true. */
  showValues?: boolean | undefined;
  formatValue?: ((value: number) => string) | undefined;
  /** Optional chart title (YBZ micro-label). */
  title?: string | undefined;
  barColor?: ColorValue | undefined;
  /** Track behind horizontal bars; `null` hides it. Default `active`. */
  trackColor?: ColorValue | null | undefined;
  labelColor?: ColorValue | undefined;
  valueColor?: ColorValue | undefined;
  /** Row wash when hovering a horizontal bar. */
  hoverBg?: ColorValue | undefined;
}

/** Horizontal or vertical bars with eighth-block precision, direct labels and values. */
export function BarChart({
  data,
  orientation = 'horizontal',
  barLength = 30,
  height = 8,
  barWidth = 3,
  gap,
  compact = false,
  max,
  showValues = true,
  formatValue = (n) => formatNumber(n),
  title,
  barColor = 'text',
  trackColor = 'active',
  labelColor = 'textMuted',
  valueColor = 'textSecondary',
  hoverBg = 'active',
}: BarChartProps): ReactNode {
  const [hovered, setHovered] = useState<number | null>(null);
  const top = max ?? Math.max(0, ...data.map((d) => d.value));
  const ratio = (v: number): number => (top <= 0 ? 0 : Math.max(0, Math.min(1, v / top)));
  const heading = title !== undefined ? (
    <Text color={labelColor} bold>
      {title.toUpperCase()}
    </Text>
  ) : null;

  if (orientation === 'horizontal') {
    const labelW = Math.max(0, ...data.map((d) => stringWidth(d.label)));
    // Every row reserves the same value column, so labels shrink alike and bars stay aligned.
    const valueW = showValues ? Math.max(0, ...data.map((d) => stringWidth(formatValue(d.value)))) : 0;
    return (
      <Box flexDirection="column" rowGap={gap ?? (compact ? 0 : 1)} flexShrink={0}>
        {heading}
        {data.map((d, i) => {
          const eighths = Math.round(ratio(d.value) * barLength * 8);
          const full = Math.floor(eighths / 8);
          const part = eighths % 8;
          const rest = barLength - full - (part > 0 ? 1 : 0);
          const fill = d.color ?? barColor;
          const track = trackColor ?? undefined;
          const isHover = hovered === i;
          return (
            <Box
              key={`${d.label}-${i}`}
              columnGap={1}
              bg={isHover ? hoverBg : undefined}
              onMouseEnter={() => { setHovered(i); }}
              onMouseLeave={() => { setHovered((h) => (h === i ? null : h)); }}
            >
              <Box width={labelW} flexShrink={1} minWidth={Math.min(labelW, 1)} overflow="hidden">
                <Text color={isHover ? 'text' : labelColor} wrap="truncate">
                  {d.label}
                </Text>
              </Box>
              <Box flexShrink={0}>
                <Text>
                  <Text color={fill}>{'█'.repeat(full)}</Text>
                  {part > 0 ? <Text color={fill} bg={track}>{LEFT_EIGHTHS[part]}</Text> : null}
                  <Text bg={track}>{' '.repeat(Math.max(0, rest))}</Text>
                </Text>
              </Box>
              {showValues ? (
                <Box width={valueW} flexShrink={0}>
                  <Text color={isHover ? 'text' : valueColor}>{formatValue(d.value)}</Text>
                </Box>
              ) : null}
            </Box>
          );
        })}
      </Box>
    );
  }

  const colGap = gap ?? 1;
  const slot = Math.max(barWidth, ...(showValues ? data.map((d) => stringWidth(formatValue(d.value))) : [0]));
  const levels = data.map((d) => Math.round(ratio(d.value) * height * 8));
  const lines: ReactNode[] = [];
  for (let row = height - 1; row >= 0; row--) {
    lines.push(
      <Box key={row} columnGap={colGap}>
        {data.map((d, i) => {
          const l = (levels[i] as number) - row * 8;
          const glyph = l >= 8 ? '█' : l <= 0 ? ' ' : (LOWER_EIGHTHS[l] as string);
          // The value sits just above the bar top.
          const valueHere = showValues && row === Math.ceil((levels[i] as number) / 8);
          return (
            <Box key={i} width={slot} justifyContent="center">
              {valueHere ? (
                <Text color={valueColor}>{formatValue(d.value)}</Text>
              ) : (
                <Text color={d.color ?? barColor}>{glyph.repeat(barWidth)}</Text>
              )}
            </Box>
          );
        })}
      </Box>,
    );
  }
  // When a bar fills the whole height, its value goes above the plot.
  const overflowValues = showValues && levels.some((l) => Math.ceil(l / 8) >= height);
  return (
    <Box flexDirection="column" flexShrink={0}>
      {heading}
      {overflowValues ? (
        <Box columnGap={colGap}>
          {data.map((d, i) => (
            <Box key={i} width={slot} justifyContent="center">
              <Text color={valueColor}>{Math.ceil((levels[i] as number) / 8) >= height ? formatValue(d.value) : ''}</Text>
            </Box>
          ))}
        </Box>
      ) : null}
      {lines}
      <Box columnGap={colGap}>
        {data.map((d, i) => (
          <Box key={i} width={slot} justifyContent="center" overflow="hidden">
            <Text color={labelColor} wrap="truncate">
              {d.label}
            </Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

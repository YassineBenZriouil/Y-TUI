import { useEffect, useState, type ReactNode } from 'react';
import type { LayoutRect } from '../../core/events.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { LEFT_EIGHTHS, renderSpans, type Span } from '../data/internal.js';

export interface ProgressBarProps {
  /** Current value. Omit (or set `indeterminate`) for work of unknown length. */
  value?: number | undefined;
  /** Default 100. */
  max?: number | undefined;
  indeterminate?: boolean | undefined;
  /** Text above the bar, left (YBZ: say what is happening). */
  label?: ReactNode | undefined;
  /** Value text: `percent` (42%), `fraction` (120 / 400), a custom string, or `false`. Default `percent`. */
  showValue?: 'percent' | 'fraction' | false | undefined;
  /** Custom value text (overrides `showValue`). */
  valueText?: string | undefined;
  /** Bar width in cells. Default: fills the parent. */
  width?: number | undefined;
  /** Bar rows. Default 1. */
  height?: number | undefined;
  /** YBZ tones: `default` (primary ink), `done`, `waiting`, `danger` (failed: the only red bar). */
  variant?: 'default' | 'done' | 'waiting' | 'danger' | undefined;
  /** Animate the indeterminate segment. Default true (set false for reduced motion). */
  animated?: boolean | undefined;
  /** Indeterminate loop length in ms. Default 1200. */
  loopDuration?: number | undefined;
  fillColor?: ColorValue | undefined;
  /** `null` hides the track. Default `active`. */
  trackColor?: ColorValue | null | undefined;
  labelColor?: ColorValue | undefined;
  valueColor?: ColorValue | undefined;
}

const TONE: Record<NonNullable<ProgressBarProps['variant']>, ColorValue> = {
  default: 'text',
  done: 'textSecondary',
  waiting: 'textMuted',
  danger: 'danger',
};

/** Paint the segment [a, b) (in cells, fractional) across `width` cells with eighth-block edges. */
export function paintSegment(width: number, a: number, b: number, fill: ColorValue, track: ColorValue | undefined): Span[] {
  const spans: Span[] = [];
  for (let i = 0; i < width; i++) {
    const l = Math.max(a, i);
    const r = Math.min(b, i + 1);
    const cov = r - l;
    if (cov <= 0.0625) spans.push({ text: ' ', color: undefined, bg: track });
    else if (cov >= 0.9375) spans.push({ text: '█', color: fill, bg: track });
    else if (l > i && r >= i + 1 && track !== undefined) {
      // Filled on the right: draw the empty left part in track ink over a fill ground.
      const e = Math.round((l - i) * 8);
      spans.push({ text: LEFT_EIGHTHS[e] as string, color: track, bg: fill });
    } else {
      const e = Math.max(1, Math.round(cov * 8));
      spans.push({ text: LEFT_EIGHTHS[e] as string, color: fill, bg: track });
    }
  }
  return spans;
}

/**
 * Determinate progress with sub-cell precision (▏▎▍▌▋▊▉█), or an animated
 * indeterminate segment. Label and value sit on a row above the bar, as in YBZ.
 */
export function ProgressBar({
  value,
  max = 100,
  indeterminate,
  label,
  showValue = 'percent',
  valueText,
  width,
  height = 1,
  variant = 'default',
  animated = true,
  loopDuration = 1200,
  fillColor,
  trackColor = 'active',
  labelColor = 'textMuted',
  valueColor = 'textMuted',
}: ProgressBarProps): ReactNode {
  const isIndeterminate = indeterminate ?? value === undefined;
  const [measured, setMeasured] = useState<number | null>(null);
  const [phase, setPhase] = useState(0.35);
  const cells = Math.max(1, width ?? measured ?? 20);
  useEffect(() => {
    if (!isIndeterminate || !animated) return undefined;
    // Start mid-loop so the segment is visible on the first frame.
    const started = Date.now() - loopDuration * 0.35;
    const timer = setInterval(() => {
      setPhase(((Date.now() - started) % loopDuration) / loopDuration);
    }, 50);
    return () => {
      clearInterval(timer);
    };
  }, [isIndeterminate, animated, loopDuration]);

  const fill = fillColor ?? TONE[variant];
  const track = trackColor ?? undefined;
  const ratio = isIndeterminate ? 0 : Math.max(0, Math.min(1, (value ?? 0) / (max || 1)));
  let spans: Span[];
  if (isIndeterminate) {
    const seg = Math.max(1, cells / 3);
    // Ease in-out across the track, entering from the left and leaving on the right.
    const eased = phase < 0.5 ? 2 * phase * phase : 1 - (-2 * phase + 2) ** 2 / 2;
    const start = animated ? -seg + (cells + seg) * eased : 0;
    spans = paintSegment(cells, start, start + seg, fill, track);
  } else {
    spans = paintSegment(cells, 0, ratio * cells, fill, track);
  }

  let text: string | undefined = valueText;
  if (text === undefined && !isIndeterminate && showValue !== false) {
    text = showValue === 'fraction' ? `${value ?? 0} / ${max}` : `${Math.round(ratio * 100)}%`;
  }
  const onLayout = (rect: LayoutRect): void => {
    if (width === undefined && rect.width > 0 && rect.width !== measured) setMeasured(rect.width);
  };
  const bar = (
    <Box flexDirection="column" flexGrow={width === undefined ? 1 : 0} flexShrink={1} flexBasis={width === undefined ? 0 : undefined} width={width} onLayout={onLayout} overflow="hidden">
      {Array.from({ length: height }, (_, r) => (
        <Text key={r} wrap="truncate">
          {renderSpans(spans)}
        </Text>
      ))}
    </Box>
  );
  if (label !== undefined) {
    return (
      <Box flexDirection="column" flexGrow={width === undefined ? 1 : 0} flexShrink={1}>
        <Box columnGap={2}>
          <Box flexGrow={1} flexShrink={1}>
            {typeof label === 'string' ? <Text color={labelColor} wrap="truncate">{label}</Text> : label}
          </Box>
          {text !== undefined ? <Text color={valueColor}>{text}</Text> : null}
        </Box>
        <Box>{bar}</Box>
      </Box>
    );
  }
  return (
    <Box columnGap={1} flexGrow={width === undefined ? 1 : 0} flexShrink={1} alignItems="flex-start">
      {bar}
      {text !== undefined ? <Text color={valueColor}>{text.padStart(4)}</Text> : null}
    </Box>
  );
}

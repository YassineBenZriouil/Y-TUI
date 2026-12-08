import { useState, type ReactNode } from 'react';
import type { LayoutRect } from '../../core/events.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useAnimation, useReducedMotion } from '../../hooks/motion.js';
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
  /**
   * How the bar is drawn. `smooth` (default): solid blocks with eighth-cell
   * edges. `ascii`: the retro `[#####.....]` (brackets included in the
   * width). `blocks`: whole-cell segments over a shaded track, `█████░░░░░`.
   */
  appearance?: 'smooth' | 'ascii' | 'blocks' | undefined;
  /** Animate the indeterminate segment. Default true; always still under reduced motion. */
  animated?: boolean | undefined;
  /** Indeterminate loop length in ms. Default 1200. */
  loopDuration?: number | undefined;
  fillColor?: ColorValue | undefined;
  /** `null` hides the track. Default `active`. */
  trackColor?: ColorValue | null | undefined;
  labelColor?: ColorValue | undefined;
  valueColor?: ColorValue | undefined;
  /** Empty cells (`.` / `░`) and brackets of the `ascii` and `blocks` appearances. Default `textMuted`. */
  emptyColor?: ColorValue | undefined;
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

/** Whole cells [a, b) of `width` in fill glyphs over empty glyphs (the `ascii` / `blocks` appearances). */
function paintCells(width: number, a: number, b: number, on: string, off: string, fill: ColorValue, empty: ColorValue): Span[] {
  const spans: Span[] = [];
  for (let i = 0; i < width; i++) {
    const lit = i >= a && i < b;
    spans.push({ text: lit ? on : off, color: lit ? fill : empty });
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
  appearance = 'smooth',
  animated = true,
  loopDuration = 1200,
  fillColor,
  trackColor = 'active',
  labelColor = 'textMuted',
  valueColor = 'textMuted',
  emptyColor = 'textMuted',
}: ProgressBarProps): ReactNode {
  const isIndeterminate = indeterminate ?? value === undefined;
  const [measured, setMeasured] = useState<number | null>(null);
  const cells = Math.max(1, width ?? measured ?? 20);
  const reduced = useReducedMotion();
  const moving = isIndeterminate && animated && !reduced;
  const loop = useAnimation({ duration: Math.max(1, loopDuration), loop: true, active: moving, fps: 20 });
  // Start mid-loop so the segment is visible on the first frame.
  const phase = (loop.linear + 0.35) % 1;

  const fill = fillColor ?? TONE[variant];
  const track = trackColor ?? undefined;
  const ratio = isIndeterminate ? 0 : Math.max(0, Math.min(1, (value ?? 0) / (max || 1)));
  // Ease in-out across the track, entering from the left and leaving on the right.
  const eased = phase < 0.5 ? 2 * phase * phase : 1 - (-2 * phase + 2) ** 2 / 2;
  let spans: Span[];
  if (appearance === 'smooth') {
    if (isIndeterminate) {
      const seg = Math.max(1, cells / 3);
      const start = moving ? -seg + (cells + seg) * eased : 0;
      spans = paintSegment(cells, start, start + seg, fill, track);
    } else {
      spans = paintSegment(cells, 0, ratio * cells, fill, track);
    }
  } else {
    const ascii = appearance === 'ascii';
    const inner = Math.max(1, ascii ? cells - 2 : cells);
    let a = 0;
    let b = Math.round(ratio * inner);
    if (isIndeterminate) {
      const seg = Math.max(1, Math.round(inner / 3));
      a = moving ? Math.round(-seg + (inner + seg) * eased) : 0;
      b = a + seg;
    }
    spans = paintCells(inner, a, b, ascii ? '#' : '█', ascii ? '.' : '░', fill, emptyColor);
    if (ascii && cells >= 3) spans = [{ text: '[', color: emptyColor }, ...spans, { text: ']', color: emptyColor }];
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

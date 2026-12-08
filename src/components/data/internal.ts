import { createElement, useCallback, useRef, useState, type ReactNode } from 'react';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

/** React-style controlled/uncontrolled state: `value` wins when defined. */
export function useControllable<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (value: T) => void,
): [T, (next: T) => void] {
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const ref = useRef(current);
  ref.current = current;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const set = useCallback(
    (next: T) => {
      if (Object.is(next, ref.current)) return;
      ref.current = next;
      if (!controlled) setInner(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );
  return [current, set];
}

export const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(max, n));

/** Eighth blocks growing from the left: index 0 = empty, 8 = full. */
export const LEFT_EIGHTHS = [' ', '▏', '▎', '▍', '▌', '▋', '▊', '▉', '█'] as const;
/** Eighth blocks growing from the bottom: index 0 = empty, 8 = full. */
export const LOWER_EIGHTHS = [' ', '▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'] as const;

/** Thumb geometry of a one-cell-wide scrollbar. */
export function scrollbarThumb(total: number, viewport: number, top: number): { start: number; size: number } {
  if (total <= viewport || viewport <= 0) return { start: 0, size: viewport };
  const size = Math.max(1, Math.round((viewport * viewport) / total));
  const maxTop = total - viewport;
  const start = Math.round((clamp(top, 0, maxTop) / maxTop) * (viewport - size));
  return { start, size };
}

/** Keep `cursor` inside the window `[top, top + viewport)`. */
export function scrollIntoView(top: number, cursor: number, viewport: number, total: number): number {
  let t = top;
  if (cursor < t) t = cursor;
  else if (cursor >= t + viewport) t = cursor - viewport + 1;
  return clamp(t, 0, Math.max(0, total - viewport));
}

/** Format numbers with thousands separators and at most `digits` decimals. */
export function formatNumber(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return String(n);
  return n.toLocaleString('en-US', { maximumFractionDigits: digits });
}

/** Group consecutive cells of equal colour into spans (fewer Text nodes). */
export interface Span {
  text: string;
  color: ColorValue | undefined;
  bg?: ColorValue | undefined;
}

export function mergeSpans(cells: readonly Span[]): Span[] {
  const out: Span[] = [];
  for (const c of cells) {
    const last = out[out.length - 1];
    if (last !== undefined && last.color === c.color && last.bg === c.bg) last.text += c.text;
    else out.push({ ...c });
  }
  return out;
}

/** Render spans as nested `<Text>` runs inside one line. */
export function renderSpans(spans: readonly Span[]): ReactNode[] {
  return mergeSpans(spans).map((s, i) => createElement(Text, { key: i, color: s.color, bg: s.bg }, s.text));
}

/**
 * Shared helpers for the controls and overlays groups. Not part of the public
 * API: nothing here is re-exported from an `index.ts`.
 */
import { useCallback, useRef, useState } from 'react';
import { mix } from '../../core/color.js';
import { useInterval, useReducedMotion, useTimeout } from '../../hooks/motion.js';
import { graphemes, stringWidth } from '../../core/width.js';
import { resolveColor, type ColorValue, type Theme } from '../../theme/theme.js';

/**
 * Controlled / uncontrolled state, like a web input: when `value` is defined
 * the component is controlled and `setValue` only calls `onChange`.
 */
export function useControllableState<T>(
  value: T | undefined,
  defaultValue: T,
  onChange: ((next: T) => void) | undefined,
): [T, (next: T) => void] {
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const currentRef = useRef(current);
  currentRef.current = current;
  const set = useCallback(
    (next: T) => {
      if (Object.is(next, currentRef.current)) return;
      currentRef.current = next;
      if (!controlled) setInner(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );
  return [current, set];
}

const hex2 = (n: number): string => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');

/** Blend `top` over `base` at `amount` (0..1) and return an opaque `#rrggbb`. */
export function blendColor(theme: Theme, base: ColorValue, top: ColorValue, amount: number): string {
  const c = mix(resolveColor(base, theme), resolveColor(top, theme), amount);
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
}

/** Spinner frames of busy buttons: the retro quadrant scan (one cell each). */
export const SPINNER_FRAMES = ['▖', '▘', '▝', '▗'] as const;

/**
 * Current frame of a spinner that advances every `interval` ms on the app
 * clock while `active`. Holds the first frame under reduced motion.
 */
export function useSpinner(active: boolean, interval = 120): string {
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState(0);
  useInterval(
    () => {
      setFrame((f) => (f + 1) % SPINNER_FRAMES.length);
    },
    active && !reduced ? interval : null,
  );
  return SPINNER_FRAMES[frame % SPINNER_FRAMES.length] as string;
}

/**
 * A renderless one-shot timer on the app clock. Give it a `key` that changes
 * whenever the countdown should start over (a hook timer only restarts when
 * its delay changes); `ms` of `null` disarms it.
 *
 * ```tsx
 * <Timeout key={revision} ms={3000} onFire={dismiss} />
 * ```
 */
export function Timeout({ ms, onFire }: { ms: number | null; onFire: () => void }): null {
  useTimeout(onFire, ms);
  return null;
}

/**
 * Whether a text caret is drawn (inverse) right now. It blinks on the app
 * clock while `active`, and stays solid while the user is typing: every
 * change of `activity` (value and caret position) shows it again and holds it
 * for at least one full phase. Steady under reduced motion or with `blink`
 * off.
 */
export function useCaretBlink(active: boolean, activity: string, blink = true, interval = 530): boolean {
  const reduced = useReducedMotion();
  const run = active && blink && !reduced;
  const [tick, setTick] = useState(0);
  const [mark, setMark] = useState({ activity, tick: 0 });
  let since = tick - mark.tick;
  if (mark.activity !== activity) {
    // Typing (or moving the caret): show it now, count from here.
    setMark({ activity, tick });
    since = 0;
  }
  useInterval(
    () => {
      setTick((t) => t + 1);
    },
    run ? Math.max(1, interval) : null,
  );
  if (!run) return true;
  return since === 0 || since % 2 === 1;
}

/** Text clipped to `width` cells (no ellipsis). */
export function clipToWidth(text: string, width: number): string {
  let out = '';
  let w = 0;
  for (const g of graphemes(text)) {
    const gw = stringWidth(g);
    if (w + gw > width) break;
    out += g;
    w += gw;
  }
  return out;
}

/** Text padded with spaces (or clipped) to exactly `width` cells. */
export function padToWidth(text: string, width: number): string {
  const clipped = clipToWidth(text, width);
  return clipped + ' '.repeat(Math.max(0, width - stringWidth(clipped)));
}

/** Whether rect `inner` lies inside rect `outer`. */
export function rectContains(
  outer: { x: number; y: number; width: number; height: number },
  inner: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    outer.width > 0 &&
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

/** Default stacking order of the overlay components (Portal `zIndex`). */
export const Z = { select: 30, modal: 20, toast: 40, tooltip: 50 } as const;

/** An option of a choice control: a plain string, or an object. */
export type ChoiceOption<V extends string = string> =
  | V
  | { value: V; label?: string | undefined; description?: string | undefined; disabled?: boolean | undefined; icon?: string | undefined };

export interface NormalizedOption<V extends string = string> {
  value: V;
  label: string;
  description: string | undefined;
  disabled: boolean;
  icon: string | undefined;
}

export function normalizeOptions<V extends string>(options: readonly ChoiceOption<V>[]): NormalizedOption<V>[] {
  return options.map((o) =>
    typeof o === 'string'
      ? { value: o, label: o, description: undefined, disabled: false, icon: undefined }
      : { value: o.value, label: o.label ?? o.value, description: o.description, disabled: o.disabled ?? false, icon: o.icon },
  );
}

/** Next enabled index from `from` in direction `dir` (wraps). Returns `from` if none. */
export function nextEnabled(options: readonly { disabled: boolean }[], from: number, dir: 1 | -1, wrap = true): number {
  const n = options.length;
  for (let step = 1; step <= n; step++) {
    let i = from + dir * step;
    if (wrap) i = ((i % n) + n) % n;
    else if (i < 0 || i >= n) return from;
    if (!(options[i] as { disabled: boolean }).disabled) return i;
  }
  return from;
}

/** First / last enabled index. */
export function edgeEnabled(options: readonly { disabled: boolean }[], last: boolean): number {
  const idx = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  return (last ? idx[idx.length - 1] : idx[0]) ?? 0;
}

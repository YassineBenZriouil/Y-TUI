import { useEffect, useState } from 'react';
import { graphemes } from '../../core/width.js';

/**
 * Internal timing for the mascot: a counter that increases every `intervalMs`
 * while `active`, and reads 0 while inactive. All mascot motion is derived
 * from tick counts, so frames are a pure function of (props, tick) and stay
 * deterministic in `renderTest`. Kept in one place so it can switch to the
 * core motion clock later without touching the component.
 */
export function useTicker(intervalMs: number, active: boolean): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => {
      setTick((t) => t + 1);
    }, intervalMs);
    return () => {
      clearInterval(timer);
    };
  }, [intervalMs, active]);
  return active ? tick : 0;
}

/**
 * Characters of `text` revealed so far, typed one at a time every `speedMs`.
 * Restarts when the text changes. Returns the full length when `active` is false.
 */
export function useTyped(text: string, speedMs: number, active: boolean): number {
  const total = graphemes(text).length;
  const [state, setState] = useState({ text, n: 0 });
  const n = state.text === text ? state.n : 0;
  const running = active && n < total;
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setState((s) => ({ text, n: (s.text === text ? s.n : 0) + 1 }));
    }, speedMs);
    return () => {
      clearInterval(timer);
    };
  }, [text, speedMs, running]);
  return active ? Math.min(n, total) : total;
}

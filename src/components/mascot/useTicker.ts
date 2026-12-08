import { useState } from 'react';
import { graphemes } from '../../core/width.js';
import { useInterval } from '../../hooks/motion.js';

/**
 * Internal timing for the mascot: a counter that increases every `intervalMs`
 * on the app clock while `active`, and reads 0 while inactive. All mascot
 * motion is derived from tick counts, so frames are a pure function of
 * (props, tick) and stay deterministic in `renderTest` (`t.advance(ms)`).
 * Callers pass `active = false` under reduced motion.
 */
export function useTicker(intervalMs: number, active: boolean): number {
  const [tick, setTick] = useState(0);
  useInterval(
    () => {
      setTick((t) => t + 1);
    },
    active ? Math.max(1, intervalMs) : null,
  );
  return active ? tick : 0;
}

/**
 * Characters of `text` revealed so far, typed one at a time every `speedMs`
 * on the app clock. Restarts when the text changes. Returns the full length
 * when `active` is false.
 */
export function useTyped(text: string, speedMs: number, active: boolean): number {
  const total = graphemes(text).length;
  const [state, setState] = useState({ text, n: 0 });
  const n = state.text === text ? state.n : 0;
  const running = active && n < total;
  useInterval(
    () => {
      setState((s) => ({ text, n: (s.text === text ? s.n : 0) + 1 }));
    },
    running ? Math.max(1, speedMs) : null,
  );
  return active ? Math.min(n, total) : total;
}

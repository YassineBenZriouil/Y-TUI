import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppInternals } from './context.js';

/** An easing curve: maps linear progress 0..1 to eased progress. */
export type Easing = (t: number) => number;

export type EasingName = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

/** Built-in easing curves (cubic). `steps(n)` jumps in `n` equal steps. */
export const easings = {
  linear: (t: number): number => t,
  easeIn: (t: number): number => t * t * t,
  easeOut: (t: number): number => 1 - (1 - t) ** 3,
  easeInOut: (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  steps: (n: number): Easing => {
    const count = Math.max(1, Math.floor(n));
    return (t: number): number => (t >= 1 ? 1 : Math.floor(t * count) / count);
  },
} as const;

/**
 * True when the app was rendered with reduced motion (the `reducedMotion`
 * option, or `YTUI_REDUCED_MOTION` / `NO_MOTION` in the environment).
 * Animated components should then show their end state and stay still.
 */
export function useReducedMotion(): boolean {
  return useAppInternals().reducedMotion;
}

/**
 * Call `callback` every `ms` on the app clock; `null` pauses. The latest
 * callback is always used, so it can read fresh state. Not affected by
 * reduced motion (it is a timer, not an animation): check
 * `useReducedMotion()` yourself when the interval drives motion.
 */
export function useInterval(callback: () => void, ms: number | null): void {
  const clock = useAppInternals().clock;
  const ref = useRef(callback);
  ref.current = callback;
  useEffect(() => {
    if (ms === null) return undefined;
    return clock.setInterval(() => {
      ref.current();
    }, ms);
  }, [clock, ms]);
}

/**
 * Call `callback` once, `ms` after mount (or after `ms` changes from `null`);
 * `null` cancels. Runs on the app clock; not affected by reduced motion.
 */
export function useTimeout(callback: () => void, ms: number | null): void {
  const clock = useAppInternals().clock;
  const ref = useRef(callback);
  ref.current = callback;
  useEffect(() => {
    if (ms === null) return undefined;
    return clock.setTimeout(() => {
      ref.current();
    }, ms);
  }, [clock, ms]);
}

export interface UseAnimationOptions {
  /** Length of one run in ms. */
  duration: number;
  /** Wait before starting, in ms. Default 0. */
  delay?: number | undefined;
  /** Easing curve or name. Default `linear`. */
  easing?: EasingName | Easing | undefined;
  /** Repeat forever (`done` never becomes true). Default false. */
  loop?: boolean | undefined;
  /** Run the animation. `false` holds it at the start; turning it back on restarts. Default true. */
  active?: boolean | undefined;
  /** Updates per second while running. Default 30. */
  fps?: number | undefined;
  /** Called once when a (non-looping) run finishes, including immediately under reduced motion. */
  onDone?: (() => void) | undefined;
}

export interface Animation {
  /** Eased progress, 0..1. */
  progress: number;
  /** Linear progress, 0..1. */
  linear: number;
  /** Milliseconds into the current run (after `delay`), 0..duration. */
  elapsed: number;
  /** True once a non-looping run has finished. */
  done: boolean;
  /** Start again from 0. */
  restart: () => void;
}

/**
 * Drive an animation from the app clock. Progress is computed from elapsed
 * time, not by counting ticks, so it stays correct when frames are dropped
 * and is exact under `renderTest`'s virtual clock (`t.advance(ms)`).
 *
 * Under reduced motion the animation is at its end state from the first
 * render: `progress` and `linear` are 1, `done` is true (also for loops,
 * which hold still), and `onDone` fires once.
 *
 * ```tsx
 * const { progress } = useAnimation({ duration: 400, easing: 'easeOut' });
 * return <Text>{'█'.repeat(Math.round(progress * 20))}</Text>;
 * ```
 */
export function useAnimation(options: UseAnimationOptions): Animation {
  const { clock, reducedMotion } = useAppInternals();
  const duration = Math.max(0, options.duration);
  const delay = Math.max(0, options.delay ?? 0);
  const loop = options.loop ?? false;
  const active = options.active ?? true;
  const fps = Math.max(1, options.fps ?? 30);
  const easingOpt = options.easing ?? 'linear';
  const ease: Easing = typeof easingOpt === 'function' ? easingOpt : easings[easingOpt];
  const onDone = useRef(options.onDone);
  onDone.current = options.onDone;

  const [run, setRun] = useState(0);
  // Identifies the current run: any change restarts from 0.
  const key = `${run}|${active}|${reducedMotion}|${delay}|${duration}|${loop}`;
  // Time since the run `key` started (including the delay).
  const [time, setTime] = useState({ key, since: 0 });
  const since = time.key === key ? time.since : 0;

  useEffect(() => {
    if (!active || reducedMotion) return undefined;
    const start = clock.now();
    const end = delay + duration;
    const step = Math.max(1, Math.round(1000 / fps));
    let cancel: () => void = () => undefined;
    // Land exactly on the start and the end of the run so neither is skipped.
    const schedule = (t: number): void => {
      let next = step;
      if (t < delay) next = Math.min(step, delay - t);
      else if (!loop) next = Math.min(step, end - t);
      cancel = clock.setTimeout(tick, Math.max(1, next));
    };
    const tick = (): void => {
      const t = clock.now() - start;
      setTime({ key, since: t });
      if (!loop && t >= end) return;
      schedule(t);
    };
    if (loop || end > 0) schedule(0);
    return () => {
      cancel();
    };
  }, [clock, key, active, reducedMotion, delay, duration, loop, fps]);

  let linear: number;
  let done: boolean;
  if (reducedMotion) {
    linear = 1;
    done = true;
  } else if (!active) {
    linear = 0;
    done = false;
  } else {
    const into = Math.max(0, since - delay);
    if (duration === 0) linear = since >= delay ? 1 : 0;
    else if (loop) linear = (into % duration) / duration;
    else linear = Math.min(1, into / duration);
    done = !loop && since >= delay + duration;
  }

  const fired = useRef<string | null>(null);
  useEffect(() => {
    if (done && fired.current !== key) {
      fired.current = key;
      onDone.current?.();
    }
  }, [done, key]);

  const restart = useCallback(() => {
    setRun((r) => r + 1);
  }, []);

  return {
    progress: linear <= 0 ? 0 : linear >= 1 ? 1 : ease(linear),
    linear,
    elapsed: linear * duration,
    done,
    restart,
  };
}

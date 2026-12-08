/**
 * The renderer-owned clock. Every Y-TUI timer and animation reads time and
 * schedules callbacks through it, so a headless test can run on virtual time
 * that only moves when the test says so.
 */
export interface Clock {
  /** Milliseconds since an arbitrary origin (monotonic). */
  now(): number;
  /** Run `callback` once after `ms`. Returns a function that cancels it. */
  setTimeout(callback: () => void, ms: number): () => void;
  /** Run `callback` every `ms` (at least 1). Returns a function that cancels it. */
  setInterval(callback: () => void, ms: number): () => void;
  /** Cancel every pending timer (called when the app unmounts). */
  dispose(): void;
}

/** A clock on real time (`performance.now` and the global timers). */
export function createRealClock(): Clock {
  const pending = new Set<() => void>();
  const track = (cancel: () => void): (() => void) => {
    const wrapped = (): void => {
      pending.delete(wrapped);
      cancel();
    };
    pending.add(wrapped);
    return wrapped;
  };
  return {
    now: () => performance.now(),
    setTimeout: (callback, ms) => {
      const cancel = track(() => {
        clearTimeout(id);
      });
      const id = setTimeout(() => {
        cancel();
        callback();
      }, Math.max(0, ms));
      return cancel;
    },
    setInterval: (callback, ms) => {
      const id = setInterval(callback, Math.max(1, ms));
      return track(() => {
        clearInterval(id);
      });
    },
    dispose: () => {
      for (const cancel of [...pending]) cancel();
    },
  };
}

interface VirtualTimer {
  id: number;
  due: number;
  /** Repeat period for intervals; 0 for one-shot timers. */
  every: number;
  callback: () => void;
}

/**
 * A clock on virtual time, starting at 0. Time never moves on its own; call
 * `advance(ms)` to move it and fire the timers that fall due, in order.
 */
export class VirtualClock implements Clock {
  private time = 0;
  private seq = 0;
  private readonly timers = new Map<number, VirtualTimer>();

  now(): number {
    return this.time;
  }

  setTimeout(callback: () => void, ms: number): () => void {
    return this.add(callback, Math.max(0, ms), 0);
  }

  setInterval(callback: () => void, ms: number): () => void {
    const every = Math.max(1, ms);
    return this.add(callback, every, every);
  }

  dispose(): void {
    this.timers.clear();
  }

  /** Number of pending timers. */
  get pending(): number {
    return this.timers.size;
  }

  private add(callback: () => void, delay: number, every: number): () => void {
    const id = ++this.seq;
    this.timers.set(id, { id, due: this.time + delay, every, callback });
    return () => {
      this.timers.delete(id);
    };
  }

  /** The next timer due at or before `limit` (earliest first, then oldest). */
  private next(limit: number): VirtualTimer | undefined {
    let best: VirtualTimer | undefined;
    for (const t of this.timers.values()) {
      if (t.due > limit) continue;
      if (best === undefined || t.due < best.due || (t.due === best.due && t.id < best.id)) best = t;
    }
    return best;
  }

  /**
   * Move time forward by `ms`, firing due timers one at a time. Before each
   * callback the clock is set to that timer's due time; `run` wraps each
   * callback (the test renderer passes React's `act` so effects scheduled by
   * one timer are in place before the next is picked). Intervals reschedule
   * from their due time, so they never drift.
   */
  advance(ms: number, run: (callback: () => void) => void = (cb) => { cb(); }): void {
    const target = this.time + Math.max(0, ms);
    for (let guard = 0; guard < 100_000; guard++) {
      const timer = this.next(target);
      if (timer === undefined) break;
      this.time = Math.max(this.time, timer.due);
      if (timer.every > 0) timer.due += timer.every;
      else this.timers.delete(timer.id);
      run(timer.callback);
    }
    this.time = target;
  }
}

/**
 * Whether the environment asks for reduced motion: `YTUI_REDUCED_MOTION=1`
 * (or `true`) turns it on and `0` (or `false`) off; otherwise a non-empty
 * `NO_MOTION` turns it on. Default false.
 */
export function detectReducedMotion(env: Record<string, string | undefined>): boolean {
  const flag = env.YTUI_REDUCED_MOTION?.trim().toLowerCase();
  if (flag === '1' || flag === 'true' || flag === 'yes') return true;
  if (flag === '0' || flag === 'false' || flag === 'no') return false;
  return env.NO_MOTION !== undefined && env.NO_MOTION !== '';
}

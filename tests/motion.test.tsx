import { useEffect, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Box, Text } from '../src/index.js';
import { detectReducedMotion, VirtualClock } from '../src/core/clock.js';
import { easings, useAnimation, useInterval, useReducedMotion, useTimeout } from '../src/hooks/motion.js';
import { renderTest } from '../src/testing/index.js';

describe('VirtualClock', () => {
  it('fires timers in time order, then insertion order, at their due time', () => {
    const clock = new VirtualClock();
    const log: string[] = [];
    clock.setTimeout(() => log.push(`b@${clock.now()}`), 20);
    clock.setTimeout(() => log.push(`a@${clock.now()}`), 10);
    clock.setTimeout(() => log.push(`c@${clock.now()}`), 20);
    clock.advance(15);
    expect(log).toEqual(['a@10']);
    expect(clock.now()).toBe(15);
    clock.advance(5);
    expect(log).toEqual(['a@10', 'b@20', 'c@20']);
  });

  it('runs intervals k times in one advance without drift', () => {
    const clock = new VirtualClock();
    const at: number[] = [];
    const cancel = clock.setInterval(() => at.push(clock.now()), 30);
    clock.advance(100);
    expect(at).toEqual([30, 60, 90]);
    cancel();
    clock.advance(100);
    expect(at).toHaveLength(3);
    expect(clock.pending).toBe(0);
  });

  it('fires timers scheduled by a callback within the same advance, and honours cancels', () => {
    const clock = new VirtualClock();
    const log: number[] = [];
    let cancelLater: () => void = () => undefined;
    clock.setTimeout(() => {
      log.push(clock.now());
      clock.setTimeout(() => log.push(clock.now()), 5);
      cancelLater();
    }, 10);
    cancelLater = clock.setTimeout(() => log.push(-1), 12);
    clock.advance(50);
    expect(log).toEqual([10, 15]);
  });

  it('clamps interval periods to 1 ms', () => {
    const clock = new VirtualClock();
    let n = 0;
    clock.setInterval(() => n++, 0);
    clock.advance(5);
    expect(n).toBe(5);
  });
});

describe('detectReducedMotion', () => {
  it('reads YTUI_REDUCED_MOTION and NO_MOTION', () => {
    expect(detectReducedMotion({})).toBe(false);
    expect(detectReducedMotion({ YTUI_REDUCED_MOTION: '1' })).toBe(true);
    expect(detectReducedMotion({ YTUI_REDUCED_MOTION: 'true' })).toBe(true);
    expect(detectReducedMotion({ NO_MOTION: '1' })).toBe(true);
    expect(detectReducedMotion({ NO_MOTION: '' })).toBe(false);
    expect(detectReducedMotion({ NO_MOTION: '1', YTUI_REDUCED_MOTION: '0' })).toBe(false);
  });
});

function Counter({ ms }: { ms: number | null }): ReactNode {
  const [n, setN] = useState(0);
  useInterval(() => {
    setN((v) => v + 1);
  }, ms);
  return <Text>{`n=${n}`}</Text>;
}

describe('renderTest virtual time', () => {
  it('does not move on its own', async () => {
    const t = renderTest(<Counter ms={10} />, { columns: 10, rows: 1 });
    await new Promise((r) => setTimeout(r, 40));
    expect(t.lastFrame()).toBe('n=0');
    expect(t.now()).toBe(0);
    t.advance(35);
    expect(t.lastFrame()).toBe('n=3');
    expect(t.now()).toBe(35);
  });

  it('useInterval pauses with null and stops on unmount', () => {
    const t = renderTest(<Counter ms={null} />, { columns: 10, rows: 1 });
    t.advance(100);
    expect(t.lastFrame()).toBe('n=0');
    t.rerender(<Counter ms={50} />);
    t.advance(100);
    expect(t.lastFrame()).toBe('n=2');
    t.unmount();
    expect(() => { t.advance(100); }).not.toThrow();
  });

  it('flush(ms) also advances the virtual clock', async () => {
    const t = renderTest(<Counter ms={10} />, { columns: 10, rows: 1 });
    await t.flush(25);
    expect(t.lastFrame()).toBe('n=2');
  });

  it('useTimeout fires once, and a timer chained from an effect fires in the same advance', () => {
    function Chain(): ReactNode {
      const [step, setStep] = useState(0);
      useTimeout(() => { setStep(1); }, 10);
      useTimeout(() => { setStep(2); }, step === 1 ? 10 : null);
      return <Text>{`step=${step}`}</Text>;
    }
    const t = renderTest(<Chain />, { columns: 10, rows: 1 });
    t.advance(25);
    expect(t.lastFrame()).toBe('step=2');
  });

  it('exposes reduced motion to components', () => {
    function Probe(): ReactNode {
      return <Text>{useReducedMotion() ? 'still' : 'moving'}</Text>;
    }
    expect(renderTest(<Probe />, { columns: 10, rows: 1 }).lastFrame()).toBe('moving');
    expect(renderTest(<Probe />, { columns: 10, rows: 1, reducedMotion: true }).lastFrame()).toBe('still');
  });
});

describe('useAnimation', () => {
  function Bar(props: { duration: number; delay?: number; loop?: boolean; easing?: 'linear' | 'easeOut'; fps?: number; onDone?: () => void }): ReactNode {
    const a = useAnimation(props);
    return (
      <Box>
        <Text>{`${a.progress.toFixed(2)} ${a.done ? 'done' : 'run'}`}</Text>
      </Box>
    );
  }

  it('derives progress from elapsed time and lands exactly on the end', () => {
    const onDone = vi.fn();
    const t = renderTest(<Bar duration={100} delay={50} fps={20} onDone={onDone} />, { columns: 20, rows: 1 });
    expect(t.lastFrame()).toBe('0.00 run');
    t.advance(50);
    expect(t.lastFrame()).toBe('0.00 run');
    t.advance(50);
    expect(t.lastFrame()).toBe('0.50 run');
    t.advance(50);
    expect(t.lastFrame()).toBe('1.00 done');
    expect(onDone).toHaveBeenCalledTimes(1);
    t.advance(500);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('samples at fps, so progress reflects the last frame', () => {
    const t = renderTest(<Bar duration={100} fps={10} />, { columns: 20, rows: 1 });
    t.advance(50);
    expect(t.lastFrame()).toBe('0.00 run');
    t.advance(50);
    expect(t.lastFrame()).toBe('1.00 done');
  });

  it('applies easing', () => {
    const t = renderTest(<Bar duration={100} easing="easeOut" fps={20} />, { columns: 20, rows: 1 });
    t.advance(50);
    expect(t.lastFrame()).toBe(`${easings.easeOut(0.5).toFixed(2)} run`);
  });

  it('loops without finishing', () => {
    const t = renderTest(<Bar duration={100} loop fps={20} />, { columns: 20, rows: 1 });
    t.advance(150);
    expect(t.lastFrame()).toBe('0.50 run');
  });

  it('jumps to the end under reduced motion and fires onDone once', () => {
    const onDone = vi.fn();
    const t = renderTest(<Bar duration={1000} onDone={onDone} />, { columns: 20, rows: 1, reducedMotion: true });
    expect(t.lastFrame()).toBe('1.00 done');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('restart() runs again from 0 and fires onDone again', () => {
    let restart: () => void = () => undefined;
    const onDone = vi.fn();
    function R(): ReactNode {
      const a = useAnimation({ duration: 100, onDone });
      useEffect(() => { restart = a.restart; });
      return <Text>{a.done ? 'done' : a.linear.toFixed(1)}</Text>;
    }
    const t = renderTest(<R />, { columns: 10, rows: 1 });
    t.advance(100);
    expect(t.lastFrame()).toBe('done');
    t.act(() => { restart(); });
    expect(t.lastFrame()).toBe('0.0');
    t.advance(100);
    expect(t.lastFrame()).toBe('done');
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('steps() easing', () => {
    const s = easings.steps(4);
    expect([0, 0.3, 0.5, 0.99, 1].map(s)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });
});

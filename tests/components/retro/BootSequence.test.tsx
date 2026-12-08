import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { BootSequence, Text, useInput } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

const opts = { columns: 40, rows: 16 };

describe('BootSequence', () => {
  it('plays the log in order, then shows its children', () => {
    const onDone = vi.fn();
    const t = renderTest(
      <BootSequence lines={['CORE', { label: 'CACHE', status: 'WARM' }]} onDone={onDone}>
        <Text>APP</Text>
      </BootSequence>,
      opts,
    );
    expect(t.lastFrame()).toContain('Y-TUI SYSTEM v0.1.0');
    expect(t.lastFrame()).not.toContain('MEMORY');
    t.advance(450);
    expect(t.lastFrame()).toMatch(/MEMORY CHECK\s+\d+K$/m);
    t.advance(400);
    expect(t.lastFrame()).toContain('MEMORY CHECK 65536K OK');
    t.advance(650);
    const log = t.lastFrame();
    expect(log).toContain('> LOADING MODULES…');
    expect(log).toMatch(/^ {2}CORE \.+ OK$/m);
    expect(log).toMatch(/^ {2}CACHE \.+ WARM$/m);
    expect(log).toContain('READY.');
    expect(onDone).not.toHaveBeenCalled();
    t.advance(700);
    expect(t.lastFrame().trim()).toBe('APP');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('lines up dot leaders to the given width', () => {
    const t = renderTest(<BootSequence memory={false} lines={['A', 'LONGER']} width={20} />, opts);
    t.advance(5000);
    const rows = t.lastFrame().split('\n').filter((l) => l.includes('..'));
    expect(rows.map((r) => r.length)).toEqual([20, 20]);
  });

  it('a key skips it without leaking the key to the app', () => {
    const heard = vi.fn();
    function App(): ReactNode {
      useInput((e) => { heard(e.key); });
      return <Text>APP</Text>;
    }
    const onDone = vi.fn();
    const t = renderTest(<BootSequence onDone={onDone}><App /></BootSequence>, opts);
    t.press('x');
    expect(t.lastFrame().trim()).toBe('APP');
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(heard).not.toHaveBeenCalled();
    t.press('y');
    expect(heard).toHaveBeenCalledWith('y');
  });

  it('a click skips it', () => {
    const t = renderTest(<BootSequence><Text>APP</Text></BootSequence>, opts);
    t.click(30, 12);
    expect(t.lastFrame().trim()).toBe('APP');
  });

  it('is not skippable when skippable is false', () => {
    const t = renderTest(<BootSequence skippable={false}><Text>APP</Text></BootSequence>, opts);
    t.press('x');
    expect(t.lastFrame()).toContain('Y-TUI SYSTEM');
  });

  it('is skipped from the start under reduced motion', () => {
    const onDone = vi.fn();
    const t = renderTest(<BootSequence onDone={onDone}><Text>APP</Text></BootSequence>, { ...opts, reducedMotion: true });
    expect(t.lastFrame().trim()).toBe('APP');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('keeps the finished log with a cursor when it has no children', () => {
    const t = renderTest(<BootSequence title="HELLO" readyText="OK." statusColor="#33ff66" lines={['X']} />, opts);
    t.advance(5000);
    const frame = t.lastFrame();
    expect(frame).toContain('OK.');
    const pos = t.find(' OK');
    expect(pos).toBeDefined();
    expect(t.cell((pos?.x ?? 0) + 1, pos?.y ?? 0)?.fg).toBe('#33ff66');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { Typewriter } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

describe('Typewriter', () => {
  it('types one grapheme per tick with a steady cursor, then hides it', () => {
    const onDone = vi.fn();
    const t = renderTest(<Typewriter text="READY." speed={10} onDone={onDone} />, { columns: 20, rows: 1 });
    expect(t.lastFrame()).toBe('█');
    t.advance(30);
    expect(t.lastFrame()).toBe('REA█');
    t.advance(25);
    expect(t.lastFrame()).toBe('READY█');
    expect(onDone).not.toHaveBeenCalled();
    t.advance(10);
    expect(t.lastFrame()).toBe('READY.');
    expect(onDone).toHaveBeenCalledTimes(1);
    t.advance(1000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('waits for delay and keeps graphemes whole', () => {
    const t = renderTest(<Typewriter text="é👍🏽x" speed={10} delay={50} cursor={false} />, { columns: 20, rows: 1 });
    t.advance(50);
    expect(t.lastFrame()).toBe('');
    t.advance(20);
    expect(t.lastFrame()).toBe('é👍🏽');
  });

  it('keeps a blinking cursor at the end when cursor is a shape', () => {
    const t = renderTest(<Typewriter text="OK" speed={10} cursor="underline" />, { columns: 20, rows: 1 });
    t.advance(20);
    expect(t.lastFrame()).toBe('OK_');
    t.advance(530);
    expect(t.lastFrame()).toBe('OK');
    t.advance(530);
    expect(t.lastFrame()).toBe('OK_');
  });

  it('shows the full text at once when instant or under reduced motion', () => {
    const a = vi.fn();
    expect(renderTest(<Typewriter text="HELLO" instant onDone={a} />, { columns: 20, rows: 1 }).lastFrame()).toBe('HELLO');
    expect(a).toHaveBeenCalledTimes(1);
    const b = vi.fn();
    expect(renderTest(<Typewriter text="HELLO" onDone={b} />, { columns: 20, rows: 1, reducedMotion: true }).lastFrame()).toBe('HELLO');
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('starts over when the text changes', () => {
    const t = renderTest(<Typewriter text="ONE" speed={10} cursor={false} />, { columns: 20, rows: 1 });
    t.advance(30);
    expect(t.lastFrame()).toBe('ONE');
    t.rerender(<Typewriter text="TWO" speed={10} cursor={false} />);
    expect(t.lastFrame()).toBe('');
    t.advance(20);
    expect(t.lastFrame()).toBe('TW');
  });

  it('paints in the given colours', () => {
    const t = renderTest(<Typewriter text="A" instant cursor color="#ff0000" cursorColor="#00ff00" />, { columns: 5, rows: 1 });
    expect(t.cell(0, 0)?.fg).toBe('#ff0000');
    expect(t.cell(1, 0)?.fg).toBe('#00ff00');
  });
});

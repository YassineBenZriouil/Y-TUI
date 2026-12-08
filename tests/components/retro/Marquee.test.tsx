import { describe, expect, it } from 'vitest';
import { Marquee } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

describe('Marquee', () => {
  it('scrolls one cell per step and wraps around with the separator', () => {
    const t = renderTest(<Marquee text="ABCDEFGH" width={4} speed={10} separator=" | " />, { columns: 10, rows: 1 });
    expect(t.lastFrame()).toBe('ABCD');
    t.advance(20);
    expect(t.lastFrame()).toBe('CDEF');
    t.advance(60);
    expect(t.lastFrame()).toBe(' | A');
    t.advance(10);
    expect(t.lastFrame()).toBe('| AB');
  });

  it('does not scroll text that fits, when paused, or under reduced motion', () => {
    const fits = renderTest(<Marquee text="HI" width={4} speed={10} />, { columns: 10, rows: 1 });
    fits.advance(100);
    expect(fits.lastFrame()).toBe('HI');
    const still = renderTest(<Marquee text="ABCDEFGH" width={4} speed={10} />, { columns: 20, rows: 1, reducedMotion: true });
    still.advance(100);
    expect(still.lastFrame()).toBe('ABC…');
    const paused = renderTest(<Marquee text="ABCDEFGH" width={5} speed={10} paused />, { columns: 20, rows: 1 });
    paused.advance(100);
    expect(paused.lastFrame()).toBe('ABCD…');
  });
});

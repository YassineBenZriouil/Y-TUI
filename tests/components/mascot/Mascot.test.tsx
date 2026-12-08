import { describe, expect, it, vi } from 'vitest';
import { Bit, Box, Mascot, ybzLight, type MascotMood } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

const MOODS: MascotMood[] = ['idle', 'thinking', 'loading', 'happy', 'sad', 'sleeping', 'surprised', 'wink'];
const BLOCKS = /^[▀-▟ ]*$/u;

describe('Mascot', () => {
  it('draws three sizes in block glyphs only', () => {
    for (const [size, rows, cols] of [['sm', 4, 12], ['md', 6, 16], ['lg', 9, 24]] as const) {
      const t = renderTest(<Mascot size={size} animated={false} />, { columns: 40, rows: 12 });
      const lines = t.lastFrame().split('\n').filter((l) => l.trim() !== '');
      expect(lines).toHaveLength(rows);
      expect(Math.max(...lines.map((l) => l.length))).toBe(cols);
      for (const l of lines) expect(l).toMatch(BLOCKS);
      t.unmount();
    }
  });

  it('draws a distinct face for every mood at every size', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const faces = MOODS.map((mood) => {
        const t = renderTest(<Mascot mood={mood} size={size} animated={false} />, { columns: 24, rows: 10 });
        // Compare glyphs and colours: `▀` over the screen and the face over `▀` differ only in colour.
        const f = Array.from({ length: 10 * 24 }, (_, i) => {
          const c = t.cell(i % 24, Math.floor(i / 24));
          return `${c?.char ?? ''}${c?.fg ?? ''}${c?.bg ?? ''}`;
        }).join('|');
        t.unmount();
        return f;
      });
      expect(new Set(faces).size).toBe(MOODS.length);
    }
  });

  it('paints the case with `text` and the screen with `bg`, and every colour is overridable', () => {
    const t = renderTest(<Mascot animated={false} />, { columns: 20, rows: 6 });
    expect(t.cell(1, 0)?.fg).toBe('#ffffff');
    // Screen pixels sit under the top bezel: `▀` with the screen colour as background.
    expect(t.cell(3, 0)?.char).toBe('▀');
    expect(t.cell(3, 0)?.bg).toBe('#000000');
    t.unmount();

    const c = renderTest(<Mascot animated={false} color="#ffb000" screen="#101010" faceColor="#00ff00" detailColor="#ff00ff" />, { columns: 20, rows: 6 });
    expect(c.cell(1, 0)?.fg).toBe('#ffb000');
    expect(c.cell(3, 0)?.bg).toBe('#101010');
    const cells = Array.from({ length: 6 * 16 }, (_, i) => c.cell(i % 16, Math.floor(i / 16)));
    expect(cells.some((cell) => cell?.fg === '#00ff00' || cell?.bg === '#00ff00')).toBe(true);
    expect(cells.some((cell) => cell?.fg === '#ff00ff' || cell?.bg === '#ff00ff')).toBe(true);
    c.unmount();
  });

  it('follows the light theme', () => {
    const t = renderTest(<Mascot animated={false} />, { columns: 20, rows: 6, theme: ybzLight });
    expect(t.cell(1, 0)?.fg).toBe('#1d1d1f');
    expect(t.cell(3, 0)?.bg).toBe('#f5f5f7');
    t.unmount();
  });

  it('blinks now and then when idle, and holds still when not animated', () => {
    const t = renderTest(<Mascot />, { columns: 20, rows: 6 });
    const open = t.lastFrame();
    const seen = new Set<string>();
    for (let i = 0; i < 30; i += 1) {
      t.advance(150);
      seen.add(t.lastFrame());
    }
    expect(seen.size).toBe(2);
    expect(seen.has(open)).toBe(true);
    t.unmount();

    const still = renderTest(<Mascot animated={false} />, { columns: 20, rows: 6 });
    const a = still.lastFrame();
    still.advance(10_000);
    expect(still.lastFrame()).toBe(a);
    still.unmount();
  });

  it('animates thinking and loading deterministically', () => {
    for (const mood of ['thinking', 'loading'] as const) {
      const run = (): string[] => {
        const t = renderTest(<Mascot mood={mood} />, { columns: 20, rows: 6 });
        const frames = [t.lastFrame()];
        for (let i = 0; i < 8; i += 1) {
          t.advance(150);
          frames.push(t.lastFrame());
        }
        t.unmount();
        return frames;
      };
      const a = run();
      expect(new Set(a).size).toBeGreaterThan(1);
      expect(run()).toEqual(a);
    }
  });

  it('drifts zZ beside a sleeping Bit', () => {
    const t = renderTest(<Mascot mood="sleeping" animated={false} />, { columns: 30, rows: 6 });
    expect(t.lastFrame()).toContain('Z');
    expect(t.lastFrame()).toContain('z');
    t.unmount();

    const live = renderTest(<Mascot mood="sleeping" />, { columns: 30, rows: 6 });
    const seen = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      live.advance(150);
      seen.add(live.lastFrame());
    }
    expect(seen.size).toBeGreaterThan(2);
    live.unmount();
  });

  it('types its speech out, then shows it whole; reduced motion shows it at once', () => {
    const t = renderTest(<Mascot say="READY." />, { columns: 50, rows: 6 });
    expect(t.lastFrame()).not.toContain('READY.');
    t.advance(35 * 3);
    expect(t.lastFrame()).toContain('REA');
    expect(t.lastFrame()).not.toContain('READY.');
    t.advance(35 * 10);
    expect(t.lastFrame()).toContain('READY.');
    expect(t.lastFrame()).toMatch(/╭─+╮/);
    t.unmount();

    const still = renderTest(<Mascot say="ERR 404: NOTHING HERE YET" animated={false} />, { columns: 60, rows: 6 });
    expect(still.lastFrame()).toContain('ERR 404: NOTHING HERE YET█');
    still.unmount();
  });

  it('wraps long speech inside the bubble width', () => {
    const t = renderTest(<Mascot say="> LOADING MODULES... OK. READY." bubbleWidth={16} animated={false} cursor={false} />, { columns: 60, rows: 8 });
    const frame = t.lastFrame();
    expect(frame).toContain('│ MODULES... OK. │');
    expect(frame).toContain('│ READY.         │');
    expect(frame).toMatch(/╭─{16}╮/);
    t.unmount();
  });

  it('reacts to a poke, calls onClick, then settles back', () => {
    const onClick = vi.fn();
    const surprised = renderTest(<Mascot mood="surprised" animated={false} />, { columns: 20, rows: 6 });
    const startled = surprised.lastFrame();
    surprised.unmount();

    const t = renderTest(<Box><Mascot mood="happy" onClick={onClick} /></Box>, { columns: 20, rows: 6 });
    const before = t.lastFrame();
    t.click(5, 2);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(t.lastFrame()).toBe(startled);
    t.advance(450);
    expect(t.lastFrame()).not.toBe(startled);
    t.advance(700);
    expect(t.lastFrame()).toBe(before);
    t.unmount();
  });

  it('holds a still frame under reduced motion, like animated={false}', () => {
    for (const mood of ['idle', 'thinking', 'loading', 'sleeping'] as const) {
      const still = renderTest(<Mascot mood={mood} say="READY." animated={false} />, { columns: 50, rows: 6 });
      const reduced = renderTest(<Mascot mood={mood} say="READY." />, { columns: 50, rows: 6, reducedMotion: true });
      expect(reduced.lastFrame()).toBe(still.lastFrame());
      reduced.advance(5000);
      expect(reduced.lastFrame()).toBe(still.lastFrame());
      still.unmount();
      reduced.unmount();
    }
  });

  it('exports Bit as an alias', () => {
    expect(Bit).toBe(Mascot);
  });
});

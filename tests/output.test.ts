import { describe, expect, it } from 'vitest';
import { Attr, CellBuffer } from '../src/core/buffer.js';
import { DEFAULT_COLOR } from '../src/core/color.js';
import { diffFrames } from '../src/core/output.js';
import { graphemes, graphemeWidth } from '../src/core/width.js';

/** A tiny terminal emulator: applies CUP, SGR, ED and text to a buffer. */
function apply(screen: CellBuffer, data: string): void {
  let x = 0;
  let y = 0;
  let fg = DEFAULT_COLOR;
  let bg = DEFAULT_COLOR;
  let attrs = 0;
  let i = 0;
  while (i < data.length) {
    if (data[i] === '\u001B' && data[i + 1] === '[') {
      let j = i + 2;
      while (j < data.length && !/[@-~]/.test(data[j] ?? '')) j++;
      const body = data.slice(i + 2, j);
      const final = data[j];
      i = j + 1;
      if (body.startsWith('?')) continue;
      if (final === 'H') {
        const [row = 1, col = 1] = body.split(';').map(Number);
        y = row - 1;
        x = col - 1;
      } else if (final === 'J') {
        for (let k = 0; k < screen.chars.length; k++) {
          screen.chars[k] = ' ';
          screen.widths[k] = 1;
          screen.fg[k] = DEFAULT_COLOR;
          screen.bg[k] = DEFAULT_COLOR;
          screen.attrs[k] = 0;
        }
      } else if (final === 'm') {
        const ps = body.split(';').map(Number);
        for (let p = 0; p < ps.length; p++) {
          const v = ps[p];
          if (v === 0) {
            fg = DEFAULT_COLOR;
            bg = DEFAULT_COLOR;
            attrs = 0;
          } else if (v === 1) attrs |= Attr.bold;
          else if (v === 2) attrs |= Attr.dim;
          else if (v === 3) attrs |= Attr.italic;
          else if (v === 4) attrs |= Attr.underline;
          else if (v === 7) attrs |= Attr.inverse;
          else if (v === 9) attrs |= Attr.strikethrough;
          else if (v === 38 || v === 48) {
            const c = ((ps[p + 2] ?? 0) << 16) | ((ps[p + 3] ?? 0) << 8) | (ps[p + 4] ?? 0);
            if (v === 38) fg = c;
            else bg = c;
            p += 4;
          }
        }
      }
      continue;
    }
    let j = i;
    while (j < data.length && data[j] !== '\u001B') j++;
    for (const g of graphemes(data.slice(i, j))) {
      const w = graphemeWidth(g) as 1 | 2;
      screen.put(x, y, g, w, { fg, bg: bg === DEFAULT_COLOR ? DEFAULT_COLOR : bg, attrs }, screen.bounds);
      // put() keeps the old bg on DEFAULT; a real terminal writes the default bg.
      const idx = screen.index(x, y);
      screen.bg[idx] = bg;
      if (w === 2) screen.bg[idx + 1] = bg;
      x += w;
    }
    i = j;
  }
}

function same(a: CellBuffer, b: CellBuffer): boolean {
  for (let k = 0; k < a.chars.length; k++) {
    if (a.chars[k] !== b.chars[k] || a.fg[k] !== b.fg[k] || a.bg[k] !== b.bg[k] || a.attrs[k] !== b.attrs[k]) return false;
  }
  return true;
}

function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

const GLYPHS = ['a', 'b', ' ', '─', '日', '😀', 'é', '█'];
const COLORS = [DEFAULT_COLOR, 0xffffff, 0x111111, 0xff3b30];

function randomFrame(r: () => number, w: number, h: number): CellBuffer {
  const b = new CellBuffer(w, h);
  const n = Math.floor(r() * 40);
  for (let k = 0; k < n; k++) {
    const g = GLYPHS[Math.floor(r() * GLYPHS.length)] ?? 'a';
    const x = Math.floor(r() * w);
    const y = Math.floor(r() * h);
    const style = {
      fg: COLORS[Math.floor(r() * COLORS.length)] ?? DEFAULT_COLOR,
      bg: COLORS[Math.floor(r() * COLORS.length)] ?? DEFAULT_COLOR,
      attrs: Math.floor(r() * 64),
    };
    b.write(x, y, g, style);
  }
  return b;
}

describe('diffFrames', () => {
  it('writes nothing when frames are identical', () => {
    const a = new CellBuffer(10, 3);
    a.write(0, 0, 'hello', { fg: 0xffffff, bg: DEFAULT_COLOR, attrs: 0 });
    expect(diffFrames(a, a.clone(), 'truecolor')).toBe('');
  });
  it('only rewrites changed cells', () => {
    const a = new CellBuffer(10, 3);
    a.write(0, 0, 'hello', { fg: 0xffffff, bg: DEFAULT_COLOR, attrs: 0 });
    const b = a.clone();
    b.write(1, 0, 'a', { fg: 0xffffff, bg: DEFAULT_COLOR, attrs: 0 });
    const out = diffFrames(a, b, 'truecolor');
    expect(out).toContain('\u001B[1;2H');
    expect(out.replace(/\u001B\[[0-9;?]*[A-Za-z]/g, '')).toBe('a');
  });
  it('redraws fully without a previous frame or after a resize', () => {
    const b = new CellBuffer(4, 2);
    expect(diffFrames(null, b, 'truecolor')).toContain('\u001B[2J');
    expect(diffFrames(new CellBuffer(3, 2), b, 'truecolor')).toContain('\u001B[2J');
  });
  it('converges: applying diffs reproduces the next frame (random frames, wide chars)', () => {
    const r = rng(42);
    for (let round = 0; round < 200; round++) {
      const w = 6 + Math.floor(r() * 10);
      const h = 1 + Math.floor(r() * 4);
      const prev = randomFrame(r, w, h);
      const next = randomFrame(r, w, h);
      const screen = new CellBuffer(w, h);
      apply(screen, diffFrames(null, prev, 'truecolor'));
      expect(same(screen, prev), `full ${round}`).toBe(true);
      apply(screen, diffFrames(prev, next, 'truecolor'));
      expect(same(screen, next), `diff ${round}`).toBe(true);
    }
  });
  it('falls back to 256 and 16 colours', () => {
    const b = new CellBuffer(1, 1);
    b.write(0, 0, 'x', { fg: 0xff3b30, bg: 0x111111, attrs: Attr.bold });
    expect(diffFrames(null, b, '256')).toMatch(/\u001B\[0;1;38;5;\d+;48;5;\d+m/);
    expect(diffFrames(null, b, '16')).toContain('\u001B[0;1;91;40m');
    expect(diffFrames(null, b, 'none')).toContain('\u001B[0;1m');
  });
});

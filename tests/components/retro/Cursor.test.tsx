import { describe, expect, it } from 'vitest';
import { Box, Cursor, Text } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

describe('Cursor', () => {
  it('blinks on the app clock and keeps its cell', () => {
    const t = renderTest(<Box><Text>{'> '}</Text><Cursor /><Text>|</Text></Box>, { columns: 10, rows: 1 });
    expect(t.lastFrame()).toBe('> █|');
    t.advance(530);
    expect(t.lastFrame()).toBe('>  |');
    t.advance(530);
    expect(t.lastFrame()).toBe('> █|');
  });

  it('has bar, underline and custom glyphs and a colour', () => {
    expect(renderTest(<Cursor shape="bar" />, { columns: 3, rows: 1 }).lastFrame()).toBe('▌');
    expect(renderTest(<Cursor shape="underline" />, { columns: 3, rows: 1 }).lastFrame()).toBe('_');
    const t = renderTest(<Cursor char="#" color="#ffb000" />, { columns: 3, rows: 1 });
    expect(t.lastFrame()).toBe('#');
    expect(t.cell(0, 0)?.fg).toBe('#ffb000');
  });

  it('stays steady when blink is off or under reduced motion', () => {
    const a = renderTest(<Cursor blink={false} />, { columns: 3, rows: 1 });
    const b = renderTest(<Cursor />, { columns: 3, rows: 1, reducedMotion: true });
    a.advance(530);
    b.advance(530);
    expect(a.lastFrame()).toBe('█');
    expect(b.lastFrame()).toBe('█');
  });
});

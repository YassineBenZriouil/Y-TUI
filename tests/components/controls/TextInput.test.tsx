import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { TextInput } from '../../../src/components/controls/index.js';
import { at, cellAt } from './helpers.js';

describe('TextInput', () => {
  it('types, moves the caret, deletes and submits', () => {
    const onSubmit = vi.fn();
    const onChange = vi.fn();
    const t = renderTest(<TextInput autoFocus label="Name" onChange={onChange} onSubmit={onSubmit} />, { columns: 30, rows: 6 });
    t.type('helo');
    t.press('left', 'l');
    expect(onChange).toHaveBeenLastCalledWith('hello');
    t.press('home', 'delete', 'end', 'backspace');
    expect(onChange).toHaveBeenLastCalledWith('ell');
    t.press('ctrl+a');
    t.type('b');
    t.press('enter');
    expect(onSubmit).toHaveBeenCalledWith('bell');
    expect(t.lastFrame()).toContain('NAME');
    expect(t.lastFrame()).toContain('bell');
  });

  it('paints the caret cell at the end of the line', () => {
    const t = renderTest(<TextInput autoFocus defaultValue="ab" />, { columns: 20, rows: 3 });
    const p = at(t, 'ab');
    const caret = cellAt(t, p.x + 2, p.y);
    expect(caret.bg).toBe('#ffffff');
  });

  it('scrolls horizontally to keep the caret visible', () => {
    const t = renderTest(<Box width={12}><TextInput autoFocus /></Box>, { columns: 20, rows: 3 });
    t.type('abcdefghijklmnop');
    const frame = t.lastFrame();
    expect(frame).toContain('mnop');
    expect(frame).not.toContain('abc');
    t.press('home');
    expect(t.lastFrame()).toContain('abc');
  });

  it('masks passwords, honours maxLength, strips newlines from paste', () => {
    const onChange = vi.fn();
    const t = renderTest(<TextInput autoFocus password maxLength={5} onChange={onChange} />, { columns: 20, rows: 3 });
    t.paste('ab\ncdefg');
    expect(onChange).toHaveBeenLastCalledWith('ab cd');
    expect(t.lastFrame()).toContain('•••••');
    expect(t.lastFrame()).not.toContain('ab');
  });

  it('works controlled and shows an error', () => {
    function C() {
      const [v, setV] = useState('x');
      return <TextInput autoFocus value={v} onChange={(n) => { setV(n.toUpperCase()); }} error={v.length > 2 ? 'Too long' : undefined} />;
    }
    const t = renderTest(<C />, { columns: 20, rows: 4 });
    t.type('ab');
    expect(t.lastFrame()).toContain('XAB');
    expect(t.lastFrame()).toContain('Too long');
  });

  it('places the caret on click and keeps typed keys from app handlers', () => {
    const onChange = vi.fn();
    const t = renderTest(<TextInput defaultValue="hello" onChange={onChange} />, { columns: 20, rows: 3 });
    const p = at(t, 'hello');
    t.click(p.x + 2, p.y);
    t.type('X');
    expect(onChange).toHaveBeenLastCalledWith('heXllo');
  });

  it('blinks a block caret on the app clock, solid while typing and under reduced motion', () => {
    const t = renderTest(<TextInput autoFocus defaultValue="ab" />, { columns: 20, rows: 3 });
    const p = at(t, 'ab');
    const bg = (): string | null => cellAt(t, p.x + 2, p.y).bg;
    expect(bg()).toBe('#ffffff');
    t.advance(530);
    expect(bg()).toBe('#ffffff');
    t.advance(530);
    expect(bg()).not.toBe('#ffffff');
    t.advance(530);
    expect(bg()).toBe('#ffffff');
    t.advance(530);
    // Typing shows it again at once and holds it for a full phase.
    t.type('c');
    expect(cellAt(t, p.x + 3, p.y).bg).toBe('#ffffff');
    t.advance(530);
    expect(cellAt(t, p.x + 3, p.y).bg).toBe('#ffffff');

    const r = renderTest(<TextInput autoFocus defaultValue="ab" />, { columns: 20, rows: 3, reducedMotion: true });
    const off = renderTest(<TextInput autoFocus defaultValue="ab" blinkCaret={false} />, { columns: 20, rows: 3 });
    for (const x of [r, off]) {
      const q = at(x, 'ab');
      for (let i = 0; i < 4; i++) {
        x.advance(530);
        expect(cellAt(x, q.x + 2, q.y).bg).toBe('#ffffff');
      }
    }
  });
});

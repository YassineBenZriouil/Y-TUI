import { describe, expect, it } from 'vitest';
import { InputParser, parseInput, type KeyInfo, type MouseInfo, type ParsedInput } from '../src/core/input.js';
import { encodeKey } from '../src/testing/keys.js';

function keys(input: string): Omit<KeyInfo, 'sequence'>[] {
  return parseInput(input).map((e) => {
    if (e.kind !== 'key') throw new Error(`expected key, got ${e.kind}`);
    const { sequence: _s, ...rest } = e.key;
    return rest;
  });
}

function k(key: string, mods: Partial<Omit<KeyInfo, 'key' | 'sequence'>> = {}): Omit<KeyInfo, 'sequence'> {
  return { key, text: '', ctrl: false, meta: false, shift: false, ...mods };
}

function mouse(input: string): MouseInfo {
  const [e] = parseInput(input);
  if (e?.kind !== 'mouse') throw new Error('expected mouse');
  return e.mouse;
}

describe('key parsing', () => {
  it('parses printable characters including unicode and emoji', () => {
    expect(keys('a')).toEqual([k('a', { text: 'a' })]);
    expect(keys('A')).toEqual([k('A', { text: 'A', shift: true })]);
    expect(keys('é日')).toEqual([k('é', { text: 'é' }), k('日', { text: '日' })]);
    expect(keys('👩‍💻')).toEqual([k('👩‍💻', { text: '👩‍💻' })]);
    expect(keys('?')).toEqual([k('?', { text: '?' })]);
  });
  it('parses control keys', () => {
    expect(keys('\r')).toEqual([k('enter')]);
    expect(keys('\n')).toEqual([k('enter')]);
    expect(keys('\t')).toEqual([k('tab')]);
    expect(keys('\u007F')).toEqual([k('backspace')]);
    expect(keys('\b')).toEqual([k('backspace')]);
    expect(keys(' ')).toEqual([k('space', { text: ' ' })]);
    expect(keys('\u001B')).toEqual([k('escape')]);
  });
  it('parses ctrl combos', () => {
    expect(keys('\u0003')).toEqual([k('c', { ctrl: true })]);
    expect(keys('\u0001')).toEqual([k('a', { ctrl: true })]);
    expect(keys('\u001A')).toEqual([k('z', { ctrl: true })]);
    expect(keys('\u0000')).toEqual([k('space', { ctrl: true })]);
    expect(keys('\u001F')).toEqual([k('_', { ctrl: true })]);
  });
  it('parses meta combos', () => {
    expect(keys('\u001Bx')).toEqual([k('x', { meta: true })]);
    expect(keys('\u001BX')).toEqual([k('X', { meta: true, shift: true })]);
    expect(keys('\u001B\u007F')).toEqual([k('backspace', { meta: true })]);
    expect(keys('\u001B\r')).toEqual([k('enter', { meta: true })]);
    expect(keys('\u001B\u001B')).toEqual([k('escape', { meta: true })]);
    expect(keys('\u001B\u001B[A')).toEqual([k('up', { meta: true })]);
  });
  it('parses arrows, home/end and their modifiers', () => {
    expect(keys('\u001B[A\u001B[B\u001B[C\u001B[D')).toEqual([k('up'), k('down'), k('right'), k('left')]);
    expect(keys('\u001BOA\u001BOD')).toEqual([k('up'), k('left')]);
    expect(keys('\u001B[H\u001B[F\u001B[1~\u001B[4~')).toEqual([k('home'), k('end'), k('home'), k('end')]);
    expect(keys('\u001B[1;5C')).toEqual([k('right', { ctrl: true })]);
    expect(keys('\u001B[1;2A')).toEqual([k('up', { shift: true })]);
    expect(keys('\u001B[1;3D')).toEqual([k('left', { meta: true })]);
    expect(keys('\u001B[1;8B')).toEqual([k('down', { ctrl: true, meta: true, shift: true })]);
  });
  it('parses editing and paging keys', () => {
    expect(keys('\u001B[2~\u001B[3~\u001B[5~\u001B[6~')).toEqual([k('insert'), k('delete'), k('pageup'), k('pagedown')]);
    expect(keys('\u001B[3;5~')).toEqual([k('delete', { ctrl: true })]);
    expect(keys('\u001B[Z')).toEqual([k('tab', { shift: true })]);
  });
  it('parses function keys', () => {
    expect(keys('\u001BOP\u001BOQ\u001BOR\u001BOS')).toEqual([k('f1'), k('f2'), k('f3'), k('f4')]);
    expect(keys('\u001B[15~\u001B[17~\u001B[21~\u001B[24~')).toEqual([k('f5'), k('f6'), k('f10'), k('f12')]);
    expect(keys('\u001B[1;2P')).toEqual([k('f1', { shift: true })]);
  });
  it('parses kitty CSI u keys', () => {
    expect(keys('\u001B[13;2u')).toEqual([k('enter', { shift: true })]);
    expect(keys('\u001B[97;5u')).toEqual([k('a', { ctrl: true })]);
    expect(keys('\u001B[97u')).toEqual([k('a', { text: 'a' })]);
  });
  it('ignores unknown CSI sequences (focus reports)', () => {
    expect(parseInput('\u001B[I\u001B[Ox')).toEqual([{ kind: 'key', key: { key: 'x', text: 'x', ctrl: false, meta: false, shift: false, sequence: 'x' } }]);
  });
  it('handles sequences split across chunks', () => {
    const p = new InputParser();
    const out: ParsedInput[] = [];
    out.push(...p.feed('\u001B'));
    expect(p.pending).toBe(true);
    out.push(...p.feed('['));
    out.push(...p.feed('1;5'));
    out.push(...p.feed('Ca'));
    expect(out.map((e) => (e.kind === 'key' ? e.key.key : e.kind))).toEqual(['right', 'a']);
    out.length = 0;
    out.push(...p.feed('\u001B[<0;1'));
    out.push(...p.feed('0;5M'));
    expect(out[0]?.kind).toBe('mouse');
  });
  it('resolves a lone ESC on flush', () => {
    const p = new InputParser();
    expect(p.feed('\u001B')).toEqual([]);
    const flushed = p.flush();
    expect(flushed).toHaveLength(1);
    expect(flushed[0]?.kind === 'key' && flushed[0].key.key).toBe('escape');
  });
  it('round-trips encodeKey', () => {
    for (const spec of ['a', 'enter', 'tab', 'shift+tab', 'ctrl+c', 'meta+x', 'up', 'ctrl+right', 'pagedown', 'f5', 'f1', 'escape', 'backspace', 'delete', 'space', 'home']) {
      const [ev] = parseInput(encodeKey(spec));
      expect(ev?.kind).toBe('key');
    }
    const [st] = parseInput(encodeKey('shift+tab'));
    expect(st?.kind === 'key' && st.key.shift && st.key.key).toBe('tab');
  });
});

describe('mouse parsing', () => {
  it('parses SGR press and release (1-based to 0-based)', () => {
    expect(mouse('\u001B[<0;10;5M')).toMatchObject({ action: 'down', button: 'left', x: 9, y: 4 });
    expect(mouse('\u001B[<0;10;5m')).toMatchObject({ action: 'up', button: 'left' });
    expect(mouse('\u001B[<2;1;1M')).toMatchObject({ action: 'down', button: 'right', x: 0, y: 0 });
    expect(mouse('\u001B[<1;1;1M')).toMatchObject({ button: 'middle' });
  });
  it('parses motion, drag and modifiers', () => {
    expect(mouse('\u001B[<35;3;4M')).toMatchObject({ action: 'move', button: 'none', x: 2, y: 3 });
    expect(mouse('\u001B[<32;3;4M')).toMatchObject({ action: 'move', button: 'left' });
    expect(mouse('\u001B[<16;1;1M')).toMatchObject({ ctrl: true, shift: false });
    expect(mouse('\u001B[<4;1;1M')).toMatchObject({ shift: true });
    expect(mouse('\u001B[<8;1;1M')).toMatchObject({ meta: true });
  });
  it('parses the wheel', () => {
    expect(mouse('\u001B[<64;5;5M')).toMatchObject({ action: 'wheel', deltaY: -1, deltaX: 0 });
    expect(mouse('\u001B[<65;5;5M')).toMatchObject({ action: 'wheel', deltaY: 1 });
    expect(mouse('\u001B[<66;5;5M')).toMatchObject({ action: 'wheel', deltaX: -1 });
  });
  it('parses legacy X10 mouse', () => {
    expect(mouse(`\u001B[M ${String.fromCharCode(33 + 4)}${String.fromCharCode(33 + 2)}`)).toMatchObject({ action: 'down', button: 'left', x: 4, y: 2 });
  });
});

describe('bracketed paste', () => {
  it('emits paste text verbatim, including escapes and newlines', () => {
    expect(parseInput('\u001B[200~hello\nworld\u001B[A\u001B[201~x')).toEqual([
      { kind: 'paste', text: 'hello\nworld\u001B[A' },
      { kind: 'key', key: { key: 'x', text: 'x', ctrl: false, meta: false, shift: false, sequence: 'x' } },
    ]);
  });
  it('handles paste split across chunks', () => {
    const p = new InputParser();
    const out = [...p.feed('\u001B[200~ab'), ...p.feed('cd\u001B[20'), ...p.feed('1~')];
    expect(out).toEqual([{ kind: 'paste', text: 'abcd' }]);
  });
});

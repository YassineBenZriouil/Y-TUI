const ESC = '\u001B';

const CSI_LETTER: Readonly<Record<string, string>> = { up: 'A', down: 'B', right: 'C', left: 'D', home: 'H', end: 'F' };
const SS3: Readonly<Record<string, string>> = { f1: 'P', f2: 'Q', f3: 'R', f4: 'S' };
const TILDE: Readonly<Record<string, number>> = {
  insert: 2, delete: 3, pageup: 5, pagedown: 6, f5: 15, f6: 17, f7: 18, f8: 19, f9: 20, f10: 21, f11: 23, f12: 24,
};
const SIMPLE: Readonly<Record<string, string>> = {
  enter: '\r', return: '\r', tab: '\t', escape: ESC, esc: ESC, backspace: '\u007F', space: ' ',
};

/**
 * Encode a key description into the bytes a terminal would send.
 * Examples: `'a'`, `'A'`, `'enter'`, `'tab'`, `'shift+tab'`, `'ctrl+c'`,
 * `'meta+x'`, `'up'`, `'ctrl+right'`, `'pagedown'`, `'f5'`, `'escape'`.
 */
export function encodeKey(spec: string): string {
  if (spec.length === 1) return spec;
  const parts = spec.split('+');
  let name = parts.pop() ?? '';
  if (name === '' && spec.endsWith('+')) name = '+';
  const mods = new Set(parts.map((p) => p.toLowerCase()));
  const ctrl = mods.has('ctrl') || mods.has('control');
  const meta = mods.has('meta') || mods.has('alt') || mods.has('option');
  const shift = mods.has('shift');
  const lower = name.toLowerCase();
  const modParam = 1 + (shift ? 1 : 0) + (meta ? 2 : 0) + (ctrl ? 4 : 0);

  const letter = CSI_LETTER[lower];
  if (letter !== undefined) return modParam > 1 ? `${ESC}[1;${modParam}${letter}` : `${ESC}[${letter}`;
  const ss3 = SS3[lower];
  if (ss3 !== undefined) return modParam > 1 ? `${ESC}[1;${modParam}${ss3}` : `${ESC}O${ss3}`;
  const tilde = TILDE[lower];
  if (tilde !== undefined) return modParam > 1 ? `${ESC}[${tilde};${modParam}~` : `${ESC}[${tilde}~`;
  if (lower === 'tab' && shift) return `${ESC}[Z`;
  const simple = SIMPLE[lower];
  if (simple !== undefined) {
    if (ctrl && lower === 'space') return '\u0000';
    return (meta ? ESC : '') + simple;
  }
  if (Array.from(name).length === 1) {
    let ch = shift ? name.toUpperCase() : name;
    if (ctrl) {
      const code = ch.toLowerCase().charCodeAt(0);
      if (code >= 97 && code <= 122) ch = String.fromCharCode(code - 96);
    }
    return (meta ? ESC : '') + ch;
  }
  throw new Error(`Y-TUI testing: unknown key "${spec}"`);
}

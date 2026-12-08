import { graphemes } from './width.js';

/** A decoded key press. */
export interface KeyInfo {
  /**
   * Key name. Printable keys use the character itself (`'a'`, `'A'`, `'é'`,
   * `'?'`). Named keys: `up down left right home end pageup pagedown insert
   * delete backspace enter escape tab space f1`…`f12`.
   */
  key: string;
  /** Text the key inserts ('' for non-printable keys and ctrl/meta combos). */
  text: string;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  /** The raw input sequence. */
  sequence: string;
}

export type MouseButton = 'left' | 'middle' | 'right' | 'none';
export type MouseAction = 'down' | 'up' | 'move' | 'wheel';

export interface MouseInfo {
  action: MouseAction;
  button: MouseButton;
  /** 0-based column. */
  x: number;
  /** 0-based row. */
  y: number;
  deltaX: number;
  deltaY: number;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  sequence: string;
}

export type ParsedInput =
  | { kind: 'key'; key: KeyInfo }
  | { kind: 'mouse'; mouse: MouseInfo }
  | { kind: 'paste'; text: string };

const ESC = '\u001B';
const PASTE_START = `${ESC}[200~`;
const PASTE_END = `${ESC}[201~`;

const CSI_FINAL: Readonly<Record<string, string>> = {
  A: 'up',
  B: 'down',
  C: 'right',
  D: 'left',
  E: 'clear',
  H: 'home',
  F: 'end',
  P: 'f1',
  Q: 'f2',
  R: 'f3',
  S: 'f4',
};

const TILDE: Readonly<Record<number, string>> = {
  1: 'home',
  2: 'insert',
  3: 'delete',
  4: 'end',
  5: 'pageup',
  6: 'pagedown',
  7: 'home',
  8: 'end',
  11: 'f1',
  12: 'f2',
  13: 'f3',
  14: 'f4',
  15: 'f5',
  17: 'f6',
  18: 'f7',
  19: 'f8',
  20: 'f9',
  21: 'f10',
  23: 'f11',
  24: 'f12',
};

function key(name: string, sequence: string, mods: Partial<Pick<KeyInfo, 'ctrl' | 'meta' | 'shift' | 'text'>> = {}): ParsedInput {
  return {
    kind: 'key',
    key: { key: name, text: mods.text ?? '', ctrl: mods.ctrl ?? false, meta: mods.meta ?? false, shift: mods.shift ?? false, sequence },
  };
}

function modifiers(param: number | undefined): { shift: boolean; meta: boolean; ctrl: boolean } {
  const m = Math.max(0, (param ?? 1) - 1);
  return { shift: (m & 1) !== 0, meta: (m & 2) !== 0 || (m & 8) !== 0, ctrl: (m & 4) !== 0 };
}

/** Decode a single (non-escape) character into a key. */
function charKey(ch: string, sequence: string, meta = false): ParsedInput {
  const code = ch.codePointAt(0) ?? 0;
  if (ch === '\r' || ch === '\n') return key('enter', sequence, { meta });
  if (ch === '\t') return key('tab', sequence, { meta });
  if (ch === '\u007F' || ch === '\b') return key('backspace', sequence, { meta });
  if (ch === ESC) return key('escape', sequence, { meta });
  if (ch === ' ') return key('space', sequence, { meta, text: meta ? '' : ' ' });
  if (code === 0) return key('space', sequence, { ctrl: true, meta });
  if (code >= 1 && code <= 26) return key(String.fromCharCode(code + 96), sequence, { ctrl: true, meta });
  if (code >= 28 && code <= 31) return key(['\\', ']', '^', '_'][code - 28] ?? '', sequence, { ctrl: true, meta });
  const lower = ch.toLowerCase();
  const shift = ch !== lower && ch === ch.toUpperCase();
  return key(ch, sequence, { meta, shift, text: meta ? '' : ch });
}

function kittyKey(code: number, sequence: string, mods: { shift: boolean; meta: boolean; ctrl: boolean }, textCode?: number): ParsedInput {
  const named: Record<number, string> = { 9: 'tab', 13: 'enter', 27: 'escape', 127: 'backspace', 32: 'space' };
  const name = named[code];
  if (name !== undefined) {
    const text = name === 'space' && !mods.ctrl && !mods.meta ? ' ' : '';
    return key(name, sequence, { ...mods, text });
  }
  const ch = String.fromCodePoint(textCode ?? code);
  const printable = !mods.ctrl && !mods.meta;
  return key(mods.shift && textCode === undefined ? ch.toUpperCase() : ch, sequence, { ...mods, text: printable ? ch : '' });
}

function sgrMouse(b: number, x: number, y: number, release: boolean, sequence: string): ParsedInput {
  const shift = (b & 4) !== 0;
  const meta = (b & 8) !== 0;
  const ctrl = (b & 16) !== 0;
  const motion = (b & 32) !== 0;
  const low = b & 3;
  const base = { x: x - 1, y: y - 1, ctrl, meta, shift, sequence, deltaX: 0, deltaY: 0 };
  if ((b & 64) !== 0) {
    const deltaY = low === 0 ? -1 : low === 1 ? 1 : 0;
    const deltaX = low === 2 ? -1 : low === 3 ? 1 : 0;
    return { kind: 'mouse', mouse: { ...base, action: 'wheel', button: 'none', deltaX, deltaY } };
  }
  const button: MouseButton = low === 0 ? 'left' : low === 1 ? 'middle' : low === 2 ? 'right' : 'none';
  const action = motion ? 'move' : release ? 'up' : 'down';
  return { kind: 'mouse', mouse: { ...base, action, button } };
}

/**
 * Incremental parser for raw terminal input. Feed it decoded strings; it
 * returns complete events and keeps partial escape sequences for the next
 * chunk. Call `flush()` after a short idle period to resolve a lone ESC.
 */
export class InputParser {
  private buffer = '';
  private pasting = false;
  private pasteText = '';

  /** True when input is waiting for more bytes (e.g. a lone ESC). */
  get pending(): boolean {
    return this.buffer.length > 0 && !this.pasting;
  }

  feed(chunk: string): ParsedInput[] {
    this.buffer += chunk;
    return this.parse(false);
  }

  /** Resolve anything pending (a lone ESC becomes the escape key). */
  flush(): ParsedInput[] {
    return this.parse(true);
  }

  private parse(final: boolean): ParsedInput[] {
    const out: ParsedInput[] = [];
    let s = this.buffer;
    let i = 0;
    while (i < s.length) {
      if (this.pasting) {
        const end = s.indexOf(PASTE_END, i);
        if (end === -1) {
          // Keep a possible partial end marker in the buffer.
          let keep = 0;
          for (let k = 1; k < PASTE_END.length; k++) if (s.endsWith(PASTE_END.slice(0, k))) keep = k;
          this.pasteText += s.slice(i, s.length - keep);
          s = s.slice(s.length - keep);
          i = 0;
          if (final && keep > 0) {
            this.pasteText += s;
            s = '';
          }
          break;
        }
        this.pasteText += s.slice(i, end);
        out.push({ kind: 'paste', text: this.pasteText });
        this.pasteText = '';
        this.pasting = false;
        i = end + PASTE_END.length;
        continue;
      }
      const ch = s[i] ?? '';
      if (ch !== ESC) {
        // A run of plain characters, split into graphemes.
        let j = i;
        while (j < s.length && s[j] !== ESC) j++;
        for (const g of graphemes(s.slice(i, j))) out.push(charKey(g, g));
        i = j;
        continue;
      }
      const consumed = this.parseEscape(s, i, final, out);
      if (consumed === 0) break; // incomplete; wait for more
      i += consumed;
    }
    this.buffer = s.slice(i);
    return out;
  }

  /** Parse an escape sequence at s[i] (which is ESC). Returns chars consumed, 0 if incomplete. */
  private parseEscape(s: string, i: number, final: boolean, out: ParsedInput[]): number {
    const next = s[i + 1];
    if (next === undefined) {
      if (!final) return 0;
      out.push(key('escape', ESC));
      return 1;
    }
    if (next === '[') {
      // CSI: parameters 0x30-0x3F, intermediates 0x20-0x2F, final 0x40-0x7E.
      if (s[i + 2] === 'M' && !/^[<\d;]/.test(s[i + 3] ?? '')) {
        // Legacy X10 mouse: ESC [ M Cb Cx Cy.
        if (s.length < i + 6) {
          if (!final) return 0;
          out.push(key('escape', ESC));
          return 1;
        }
        const b = (s.charCodeAt(i + 3) || 32) - 32;
        const x = (s.charCodeAt(i + 4) || 33) - 32;
        const y = (s.charCodeAt(i + 5) || 33) - 32;
        const release = (b & 3) === 3 && (b & 64) === 0 && (b & 32) === 0;
        out.push(sgrMouse(release ? b & ~3 : b, x, y, release, s.slice(i, i + 6)));
        return 6;
      }
      let j = i + 2;
      while (j < s.length && /[0-?]/.test(s[j] ?? '')) j++;
      while (j < s.length && /[ -/]/.test(s[j] ?? '')) j++;
      if (j >= s.length) {
        if (!final) return 0;
        // Unterminated: treat as escape followed by text.
        out.push(key('escape', ESC));
        return 1;
      }
      const seq = s.slice(i, j + 1);
      this.decodeCsi(seq, out);
      return j + 1 - i;
    }
    if (next === 'O') {
      const f = s[i + 2];
      if (f === undefined) {
        if (!final) return 0;
        out.push(charKey('O', `${ESC}O`, true));
        return 2;
      }
      const name = CSI_FINAL[f];
      const seq = s.slice(i, i + 3);
      if (name !== undefined) out.push(key(name, seq));
      else out.push(charKey(f, seq, true));
      return 3;
    }
    if (next === ESC) {
      // ESC ESC [ ... is meta + an escape sequence; ESC ESC alone is meta+escape.
      if (s[i + 2] === '[' || s[i + 2] === 'O') {
        const inner: ParsedInput[] = [];
        const n = this.parseEscape(s, i + 1, final, inner);
        if (n === 0) return 0;
        for (const ev of inner) {
          if (ev.kind === 'key') out.push({ kind: 'key', key: { ...ev.key, meta: true, sequence: ESC + ev.key.sequence } });
          else out.push(ev);
        }
        return 1 + n;
      }
      out.push(key('escape', `${ESC}${ESC}`, { meta: true }));
      return 2;
    }
    // Meta + character (Alt sends ESC prefix).
    const g = graphemes(s.slice(i + 1, i + 9))[0] ?? next;
    out.push(charKey(g, ESC + g, true));
    return 1 + g.length;
  }

  private decodeCsi(seq: string, out: ParsedInput[]): void {
    if (seq === PASTE_START) {
      this.pasting = true;
      this.pasteText = '';
      return;
    }
    const final = seq[seq.length - 1] ?? '';
    const body = seq.slice(2, -1);
    const sgr = /^<(\d+);(\d+);(\d+)$/.exec(body);
    if (sgr && (final === 'M' || final === 'm')) {
      out.push(sgrMouse(Number(sgr[1]), Number(sgr[2]), Number(sgr[3]), final === 'm', seq));
      return;
    }
    const params = body.split(';').map((p) => (p === '' ? undefined : Number(p.split(':')[0])));
    if (final === '~') {
      const name = TILDE[params[0] ?? 0];
      if (name !== undefined) out.push(key(name, seq, modifiers(params[1])));
      return;
    }
    if (final === 'Z') {
      out.push(key('tab', seq, { shift: true }));
      return;
    }
    if (final === 'u') {
      const textCode = body.split(';')[2];
      out.push(kittyKey(params[0] ?? 0, seq, modifiers(params[1]), textCode === undefined ? undefined : Number(textCode)));
      return;
    }
    const name = CSI_FINAL[final];
    if (name !== undefined) out.push(key(name, seq, modifiers(params[1])));
    // Anything else (focus reports, device replies) is ignored.
  }
}

/** Parse a complete input string in one go (lone ESC resolved as escape). */
export function parseInput(input: string): ParsedInput[] {
  const p = new InputParser();
  return [...p.feed(input), ...p.flush()];
}

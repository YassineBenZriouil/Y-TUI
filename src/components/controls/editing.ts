/**
 * Text editing model shared by TextInput and TextArea (internal). The value is
 * handled as an array of graphemes; the caret is a grapheme index.
 */
import { graphemes } from '../../core/width.js';
import type { KeyInfo } from '../../core/input.js';

export interface EditState {
  value: string;
  /** Caret, as a grapheme index (0..length). */
  cursor: number;
}

export type EditResult =
  | { kind: 'edit'; state: EditState }
  | { kind: 'move'; cursor: number }
  | { kind: 'submit' }
  | { kind: 'ignored' };

const isWordChar = (g: string): boolean => /[\p{L}\p{N}_]/u.test(g);

function wordLeft(g: readonly string[], i: number): number {
  let j = i;
  while (j > 0 && !isWordChar(g[j - 1] as string)) j--;
  while (j > 0 && isWordChar(g[j - 1] as string)) j--;
  return j;
}

function wordRight(g: readonly string[], i: number): number {
  let j = i;
  while (j < g.length && !isWordChar(g[j] as string)) j++;
  while (j < g.length && isWordChar(g[j] as string)) j++;
  return j;
}

function lineStart(g: readonly string[], i: number): number {
  let j = i;
  while (j > 0 && g[j - 1] !== '\n') j--;
  return j;
}

function lineEnd(g: readonly string[], i: number): number {
  let j = i;
  while (j < g.length && g[j] !== '\n') j++;
  return j;
}

/** Normalise inserted text: CRLF to LF, tabs to spaces; single-line inputs turn newlines into spaces. */
export function sanitizeInsert(text: string, multiline: boolean): string {
  const t = text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  return multiline ? t : t.replace(/\n+/g, ' ');
}

/** Insert text at the caret, honouring `maxLength` (in graphemes). */
export function insertText(state: EditState, text: string, maxLength: number | undefined, multiline: boolean): EditState {
  const g = graphemes(state.value);
  let ins = graphemes(sanitizeInsert(text, multiline));
  if (maxLength !== undefined) ins = ins.slice(0, Math.max(0, maxLength - g.length));
  if (ins.length === 0) return state;
  g.splice(state.cursor, 0, ...ins);
  return { value: g.join(''), cursor: state.cursor + ins.length };
}

function remove(g: string[], from: number, to: number): EditState {
  g.splice(from, to - from);
  return { value: g.join(''), cursor: from };
}

/**
 * Apply one key to the edit state. Vertical movement (up/down) is left to the
 * caller, which knows the visual layout.
 */
export function applyEditKey(
  state: EditState,
  key: KeyInfo,
  options: { multiline: boolean; maxLength?: number | undefined },
): EditResult {
  const g = graphemes(state.value);
  const c = Math.min(state.cursor, g.length);
  const { multiline } = options;
  switch (key.key) {
    case 'left':
      return { kind: 'move', cursor: key.ctrl || key.meta ? wordLeft(g, c) : Math.max(0, c - 1) };
    case 'right':
      return { kind: 'move', cursor: key.ctrl || key.meta ? wordRight(g, c) : Math.min(g.length, c + 1) };
    case 'home':
      return { kind: 'move', cursor: key.ctrl ? 0 : lineStart(g, c) };
    case 'end':
      return { kind: 'move', cursor: key.ctrl ? g.length : lineEnd(g, c) };
    case 'backspace':
      if (key.ctrl || key.meta) return c === 0 ? { kind: 'ignored' } : { kind: 'edit', state: remove(g, wordLeft(g, c), c) };
      return c === 0 ? { kind: 'move', cursor: 0 } : { kind: 'edit', state: remove(g, c - 1, c) };
    case 'delete':
      return c >= g.length ? { kind: 'move', cursor: c } : { kind: 'edit', state: remove(g, c, c + 1) };
    case 'enter':
      if (multiline && !key.ctrl && !key.meta) return { kind: 'edit', state: insertText({ value: state.value, cursor: c }, '\n', options.maxLength, true) };
      return { kind: 'submit' };
    default:
      break;
  }
  if (key.ctrl) {
    switch (key.key) {
      case 'a':
        return { kind: 'move', cursor: lineStart(g, c) };
      case 'e':
        return { kind: 'move', cursor: lineEnd(g, c) };
      case 'b':
        return { kind: 'move', cursor: Math.max(0, c - 1) };
      case 'f':
        return { kind: 'move', cursor: Math.min(g.length, c + 1) };
      case 'd':
        return c >= g.length ? { kind: 'move', cursor: c } : { kind: 'edit', state: remove(g, c, c + 1) };
      case 'h':
        return c === 0 ? { kind: 'move', cursor: 0 } : { kind: 'edit', state: remove(g, c - 1, c) };
      case 'u':
        return { kind: 'edit', state: remove(g, lineStart(g, c), c) };
      case 'k':
        return { kind: 'edit', state: remove(g, c, lineEnd(g, c)) };
      case 'w':
        return { kind: 'edit', state: remove(g, wordLeft(g, c), c) };
      default:
        return { kind: 'ignored' };
    }
  }
  if (key.meta) {
    switch (key.key) {
      case 'b':
        return { kind: 'move', cursor: wordLeft(g, c) };
      case 'f':
        return { kind: 'move', cursor: wordRight(g, c) };
      case 'd':
        return { kind: 'edit', state: remove(g, c, wordRight(g, c)) };
      default:
        return { kind: 'ignored' };
    }
  }
  if (key.text !== '') return { kind: 'edit', state: insertText({ value: state.value, cursor: c }, key.text, options.maxLength, multiline) };
  return { kind: 'ignored' };
}

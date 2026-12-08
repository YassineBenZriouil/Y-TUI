import { Attr, type CellBuffer } from './buffer.js';
import { DEFAULT_COLOR, sgrColor, type ColorDepth } from './color.js';
import { OSC8_CLOSE, osc8Open } from './hyperlinks.js';

const ESC = '\u001B';

/** Terminal control sequences used by Y-TUI. */
export const ansi = {
  enterAltScreen: `${ESC}[?1049h`,
  exitAltScreen: `${ESC}[?1049l`,
  hideCursor: `${ESC}[?25l`,
  showCursor: `${ESC}[?25h`,
  clearScreen: `${ESC}[2J`,
  home: `${ESC}[H`,
  reset: `${ESC}[0m`,
  /** Click + drag + any-motion reporting, SGR encoding. */
  enableMouse: `${ESC}[?1000h${ESC}[?1002h${ESC}[?1003h${ESC}[?1006h`,
  disableMouse: `${ESC}[?1006l${ESC}[?1003l${ESC}[?1002l${ESC}[?1000l`,
  enableBracketedPaste: `${ESC}[?2004h`,
  disableBracketedPaste: `${ESC}[?2004l`,
  beginSync: `${ESC}[?2026h`,
  endSync: `${ESC}[?2026l`,
  disableAutowrap: `${ESC}[?7l`,
  enableAutowrap: `${ESC}[?7h`,
  moveTo: (x: number, y: number): string => `${ESC}[${y + 1};${x + 1}H`,
} as const;

/** SGR sequence for a cell style at a colour depth. */
export function sgr(fg: number, bg: number, attrs: number, depth: ColorDepth): string {
  const parts = ['0'];
  if (attrs & Attr.bold) parts.push('1');
  if (attrs & Attr.dim) parts.push('2');
  if (attrs & Attr.italic) parts.push('3');
  if (attrs & Attr.underline) parts.push('4');
  if (attrs & Attr.inverse) parts.push('7');
  if (attrs & Attr.strikethrough) parts.push('9');
  if (fg !== DEFAULT_COLOR && depth !== 'none') parts.push(sgrColor(fg, depth, false));
  if (bg !== DEFAULT_COLOR && depth !== 'none') parts.push(sgrColor(bg, depth, true));
  return `${ESC}[${parts.join(';')}m`;
}

function sameLink(a: CellBuffer, b: CellBuffer, i: number): boolean {
  const x = a.links[i] ?? 0;
  const y = b.links[i] ?? 0;
  if (x === 0 || y === 0) return x === y;
  return a.hrefAt(i) === b.hrefAt(i);
}

function sameCell(a: CellBuffer, b: CellBuffer, i: number): boolean {
  return (
    a.chars[i] === b.chars[i] &&
    a.fg[i] === b.fg[i] &&
    a.bg[i] === b.bg[i] &&
    a.attrs[i] === b.attrs[i] &&
    a.widths[i] === b.widths[i] &&
    sameLink(a, b, i)
  );
}

export interface DiffOptions {
  /** Emit OSC 8 hyperlinks for cells that carry one. Default false. */
  hyperlinks?: boolean | undefined;
}

/**
 * Produce the escape sequence that turns a terminal showing `prev` into one
 * showing `next`. Only changed cells are written. With `prev` null (or a size
 * change) the whole screen is redrawn.
 */
export function diffFrames(prev: CellBuffer | null, next: CellBuffer, depth: ColorDepth, options: DiffOptions = {}): string {
  const links = options.hyperlinks === true;
  /** URL of the hyperlink currently open in the terminal ('' = none). */
  let open = '';
  const full = prev?.width !== next.width || prev.height !== next.height;
  let out = full ? ansi.reset + ansi.clearScreen : '';
  let cx = -1;
  let cy = -1;
  let style = '';
  for (let y = 0; y < next.height; y++) {
    for (let x = 0; x < next.width; x++) {
      const i = y * next.width + x;
      const w = next.widths[i] ?? 1;
      if (w === 0) continue;
      let changed = full || !sameCell(prev, next, i);
      // A wide char must be rewritten if its right half changed underneath.
      if (!changed && w === 2 && x + 1 < next.width) changed = !sameCell(prev as CellBuffer, next, i + 1);
      if (!changed) continue;
      if (cx !== x || cy !== y) {
        // Hyperlinks stay open across cursor moves: close at the end of each run.
        if (open !== '') {
          out += OSC8_CLOSE;
          open = '';
        }
        out += ansi.moveTo(x, y);
      }
      if (links) {
        const href = next.hrefAt(i) ?? '';
        if (href !== open) {
          if (open !== '') out += OSC8_CLOSE;
          const seq = href === '' ? '' : osc8Open(href);
          out += seq;
          open = seq === '' ? '' : href;
        }
      }
      const s = sgr(next.fg[i] ?? DEFAULT_COLOR, next.bg[i] ?? DEFAULT_COLOR, next.attrs[i] ?? 0, depth);
      if (s !== style) {
        out += s;
        style = s;
      }
      out += next.chars[i] ?? ' ';
      cx = x + w;
      cy = y;
    }
  }
  if (out.length === 0) return '';
  if (open !== '') out += OSC8_CLOSE;
  return out + ansi.reset;
}

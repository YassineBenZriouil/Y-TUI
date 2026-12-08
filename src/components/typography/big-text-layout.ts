/**
 * Pure layout for big block text: turns a string into rows of Unicode block
 * characters (full blocks, half blocks and quadrants, U+2580–U+259F), with
 * word wrapping, alignment and an optional drop shadow. No React here.
 */
import { FONT_5, FONT_7, type PixelFont } from './fonts.js';

/** Big text sizes: `xl` ≈ 3 rows, `2xl` = 5 rows, `3xl` = 7 rows per line. */
export type BigTextSize = 'xl' | '2xl' | '3xl';
/** `block`: solid pixels. `slim`: half the width. `shade`: solid pixels plus a drop shadow one pixel down and right, in the shadow colour. */
export type BigTextFont = 'block' | 'slim' | 'shade';
export type BigTextAlign = 'left' | 'center' | 'right';

export interface BigTextLayoutOptions {
  size?: BigTextSize | undefined;
  font?: BigTextFont | undefined;
  /** Empty pixels between glyphs (default 1). A pixel is one cell wide, two cells in `2xl`/`3xl` block and shade. */
  letterSpacing?: number | undefined;
  /** Maximum width in cells. Words wrap onto new lines; over-long words break between glyphs. Default: no limit. */
  width?: number | undefined;
  /** Alignment of wrapped lines inside the block (default `left`). */
  align?: BigTextAlign | undefined;
  /** Blank rows between wrapped lines (default 1). */
  lineGap?: number | undefined;
}

/** A run of characters on one row; `shadow` runs are painted in the shadow colour. */
export interface BigTextRun {
  text: string;
  shadow: boolean;
  /** The background of the run is the shadow colour (ink half-blocks over the shadow). */
  shadowBg: boolean;
}

export interface BigTextLayout {
  /** One entry per terminal row. Every row is padded to `width`. */
  rows: BigTextRun[][];
  /** The source text of each laid-out line. */
  lines: string[];
  width: number;
  height: number;
}

type Mode = 'half' | 'quad' | 'full1' | 'full2';

const QUADRANTS = [' ', '▗', '▖', '▄', '▝', '▐', '▞', '▟', '▘', '▚', '▌', '▙', '▀', '▜', '▛', '█'];

function config(size: BigTextSize, font: BigTextFont): { font: PixelFont; mode: Mode; shadow: boolean } {
  const pixelFont = size === '3xl' ? FONT_7 : FONT_5;
  const shadow = font === 'shade';
  if (size === 'xl') return { font: pixelFont, mode: font === 'slim' ? 'quad' : 'half', shadow };
  return { font: pixelFont, mode: font === 'slim' ? 'full1' : 'full2', shadow };
}

/** Normalise a character to one the font draws (lowercase → capitals, unknown → `?`). */
function glyphKey(font: PixelFont, ch: string): string {
  if (ch === '\t') return ' ';
  if (font.glyphs[ch] !== undefined) return ch;
  const upper = ch.toUpperCase();
  return font.glyphs[upper] !== undefined ? upper : '?';
}

function glyph(font: PixelFont, key: string): readonly string[] {
  return font.glyphs[key] ?? (font.glyphs['?'] as readonly string[]);
}

function glyphWidth(font: PixelFont, key: string): number {
  return glyph(font, key)[0]?.length ?? 0;
}

/** Width in pixels of a run of glyph keys. */
function pixelWidth(font: PixelFont, keys: readonly string[], spacing: number): number {
  if (keys.length === 0) return 0;
  let w = spacing * (keys.length - 1);
  for (const k of keys) w += glyphWidth(font, k);
  return w;
}

function cellsFor(mode: Mode, px: number): number {
  if (mode === 'full2') return px * 2;
  if (mode === 'quad') return Math.ceil(px / 2);
  return px;
}

function rowsFor(mode: Mode, height: number): number {
  return mode === 'half' || mode === 'quad' ? Math.ceil(height / 2) : height;
}

/** One cell of rasterised big text. */
interface Cell {
  ch: string;
  /** The glyph is painted in the shadow colour (otherwise the ink colour). */
  shadow: boolean;
  /** The cell background is the shadow colour (ink half-block over shadow). */
  shadowBg: boolean;
}

const EMPTY: Cell = { ch: ' ', shadow: false, shadowBg: false };

/** Pixel values: 0 empty, 1 ink, 2 shadow. */
function quadCell(bits: readonly number[]): Cell {
  const mask = (v: number): number => bits.reduce((m, b, i) => m | (b === v ? 8 >> i : 0), 0);
  const ink = mask(1);
  const shade = mask(2);
  if (ink === 0 && shade === 0) return EMPTY;
  if (ink === 0) return { ch: QUADRANTS[shade] ?? ' ', shadow: true, shadowBg: false };
  return { ch: QUADRANTS[ink] ?? ' ', shadow: false, shadowBg: shade !== 0 };
}

/** Rasterise one line of glyph keys to rows of cells. */
function rasterLine(font: PixelFont, keys: readonly string[], spacing: number, mode: Mode, shadow: boolean): Cell[][] {
  const extra = shadow ? 1 : 0;
  const pxW = pixelWidth(font, keys, spacing) + extra;
  const pxH = font.height + extra;
  const px: number[][] = Array.from({ length: pxH }, () => new Array<number>(pxW).fill(0));
  let x = 0;
  keys.forEach((k, i) => {
    const g = glyph(font, k);
    for (let y = 0; y < font.height; y++) {
      const row = g[y] ?? '';
      for (let gx = 0; gx < row.length; gx++) {
        if (row[gx] !== '#') continue;
        (px[y] as number[])[x + gx] = 1;
        // Drop shadow one pixel right and down, under the ink.
        if (shadow && (px[y + 1] as number[])[x + gx + 1] === 0) (px[y + 1] as number[])[x + gx + 1] = 2;
      }
    }
    x += glyphWidth(font, k) + (i < keys.length - 1 ? spacing : 0);
  });
  const at = (y: number, xx: number): number => px[y]?.[xx] ?? 0;
  const solid = (v: number): Cell => (v === 0 ? EMPTY : { ch: '█', shadow: v === 2, shadowBg: false });
  const rows: Cell[][] = [];
  const h = rowsFor(mode, pxH);
  const w = cellsFor(mode, pxW);
  for (let r = 0; r < h; r++) {
    const cells: Cell[] = [];
    for (let c = 0; c < w; c++) {
      if (mode === 'full1') cells.push(solid(at(r, c)));
      else if (mode === 'full2') cells.push(solid(at(r, c >> 1)));
      else if (mode === 'half') {
        const t = at(2 * r, c);
        const b = at(2 * r + 1, c);
        if (t === b) cells.push(solid(t));
        else if (b === 0) cells.push({ ch: '▀', shadow: t === 2, shadowBg: false });
        else if (t === 0) cells.push({ ch: '▄', shadow: b === 2, shadowBg: false });
        else cells.push({ ch: t === 1 ? '▀' : '▄', shadow: false, shadowBg: true });
      } else {
        cells.push(quadCell([at(2 * r, 2 * c), at(2 * r, 2 * c + 1), at(2 * r + 1, 2 * c), at(2 * r + 1, 2 * c + 1)]));
      }
    }
    rows.push(cells);
  }
  return rows;
}

function toKeys(font: PixelFont, text: string): string[] {
  return Array.from(text, (ch) => glyphKey(font, ch));
}

/** Greedy word wrap of one paragraph (no `\n`) into lines of glyph keys. */
function wrapParagraph(font: PixelFont, text: string, spacing: number, mode: Mode, extra: number, width: number): string[][] {
  const fits = (keys: readonly string[]): boolean => cellsFor(mode, pixelWidth(font, keys, spacing) + extra) <= width;
  const words = text.split(' ').filter((w) => w.length > 0);
  const lines: string[][] = [];
  let line: string[] = [];
  for (const word of words) {
    let keys = toKeys(font, word);
    const candidate = line.length === 0 ? keys : [...line, ' ', ...keys];
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (line.length > 0) lines.push(line);
    // Break a word that is wider than the whole line between glyphs.
    while (keys.length > 0 && !fits(keys)) {
      let n = 1;
      while (n < keys.length && fits(keys.slice(0, n + 1))) n++;
      lines.push(keys.slice(0, n));
      keys = keys.slice(n);
    }
    line = keys;
  }
  if (line.length > 0 || lines.length === 0) lines.push(line);
  return lines;
}

function runsOf(cells: readonly Cell[]): BigTextRun[] {
  const runs: BigTextRun[] = [];
  for (const cell of cells) {
    const last = runs[runs.length - 1];
    const blank = cell.ch === ' ';
    if (last !== undefined && (blank ? !last.shadowBg : last.shadow === cell.shadow && last.shadowBg === cell.shadowBg)) last.text += cell.ch;
    else runs.push({ text: cell.ch, shadow: cell.shadow, shadowBg: cell.shadowBg });
  }
  return runs;
}

/** Lay out `text` as big block text. */
export function layoutBigText(text: string, options: BigTextLayoutOptions = {}): BigTextLayout {
  const { font, mode, shadow } = config(options.size ?? '2xl', options.font ?? 'block');
  const spacing = Math.max(0, Math.floor(options.letterSpacing ?? 1));
  const width = options.width === undefined ? Infinity : Math.max(1, Math.floor(options.width));
  const lineGap = Math.max(0, Math.floor(options.lineGap ?? 1));
  const extra = shadow ? 1 : 0;
  const source = text.replace(/\r\n?/g, '\n');
  if (source.trim() === '') return { rows: [], lines: [], width: 0, height: 0 };

  const lines: string[][] = [];
  for (const para of source.split('\n')) lines.push(...wrapParagraph(font, para, spacing, mode, extra, width));

  const blocks = lines.map((keys) => rasterLine(font, keys, spacing, mode, shadow).map((r) => (r.length > width ? r.slice(0, width) : r)));
  const pad = (n: number): Cell[] => new Array<Cell>(Math.max(0, n)).fill(EMPTY);
  const blockWidth = Math.max(0, ...blocks.flatMap((b) => b.map((r) => r.length)));
  const align = options.align ?? 'left';
  const rows: BigTextRun[][] = [];
  blocks.forEach((block, i) => {
    if (i > 0) for (let g = 0; g < lineGap; g++) rows.push([{ text: ' '.repeat(blockWidth), shadow: false, shadowBg: false }]);
    const lw = Math.max(0, ...block.map((r) => r.length));
    const free = blockWidth - lw;
    const left = align === 'center' ? Math.floor(free / 2) : align === 'right' ? free : 0;
    for (const row of block) rows.push(runsOf([...pad(left), ...row, ...pad(lw - row.length), ...pad(blockWidth - left - lw)]));
  });
  return {
    rows,
    lines: lines.map((keys) => keys.join('')),
    width: blockWidth,
    height: rows.length,
  };
}

/** Size in cells that `text` takes as big text (same options as `layoutBigText`). */
export function measureBigText(text: string, options: BigTextLayoutOptions = {}): { width: number; height: number } {
  const { width, height } = layoutBigText(text, options);
  return { width, height };
}

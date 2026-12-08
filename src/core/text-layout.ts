import { graphemes, graphemeWidth, stripAnsi } from './width.js';

/** How text that is wider than its box is handled. */
export type TextWrap = 'wrap' | 'truncate' | 'truncate-end' | 'truncate-middle' | 'truncate-start';

export interface Glyph<S> {
  g: string;
  w: 0 | 1 | 2;
  style: S;
}

export type Line<S> = Glyph<S>[];

const TAB = '    ';

/** Turn styled string segments into glyphs, splitting hard lines on '\n'. */
export function toGlyphLines<S>(segments: readonly { text: string; style: S }[]): Line<S>[] {
  const lines: Line<S>[] = [[]];
  for (const seg of segments) {
    const clean = stripAnsi(seg.text).replace(/\r\n?/g, '\n').replace(/\t/g, TAB);
    for (const g of graphemes(clean)) {
      if (g === '\n') {
        lines.push([]);
        continue;
      }
      const w = graphemeWidth(g);
      if (w === 0 && g.codePointAt(0) !== undefined && (g.codePointAt(0) ?? 0) < 0x20) continue;
      lines[lines.length - 1]?.push({ g, w, style: seg.style });
    }
  }
  return lines;
}

export function lineWidth<S>(line: Line<S>): number {
  let w = 0;
  for (const gl of line) w += gl.w;
  return w;
}

function isSpace<S>(gl: Glyph<S>): boolean {
  return gl.g === ' ';
}

function trimEnd<S>(line: Line<S>): Line<S> {
  let end = line.length;
  while (end > 0 && isSpace(line[end - 1] as Glyph<S>)) end--;
  return end === line.length ? line : line.slice(0, end);
}

function wrapLine<S>(line: Line<S>, width: number): Line<S>[] {
  if (lineWidth(line) <= width) return [line];
  const out: Line<S>[] = [];
  let cur: Line<S> = [];
  let curW = 0;
  let i = 0;
  while (i < line.length) {
    const first = line[i] as Glyph<S>;
    const space = isSpace(first);
    let j = i;
    let tokW = 0;
    while (j < line.length && isSpace(line[j] as Glyph<S>) === space) {
      tokW += (line[j] as Glyph<S>).w;
      j++;
    }
    const token = line.slice(i, j);
    i = j;
    if (space) {
      if (cur.length === 0 && out.length > 0) continue;
      for (const gl of token) {
        if (curW + gl.w > width) break;
        cur.push(gl);
        curW += gl.w;
      }
      continue;
    }
    if (curW + tokW <= width) {
      cur.push(...token);
      curW += tokW;
      continue;
    }
    if (cur.length > 0) {
      out.push(trimEnd(cur));
      cur = [];
      curW = 0;
    }
    if (tokW <= width) {
      cur.push(...token);
      curW = tokW;
      continue;
    }
    // A single word wider than the line: break it by grapheme.
    for (const gl of token) {
      if (curW + gl.w > width && cur.length > 0) {
        out.push(cur);
        cur = [];
        curW = 0;
      }
      if (gl.w > width) continue;
      cur.push(gl);
      curW += gl.w;
    }
  }
  if (cur.length > 0 || out.length === 0) out.push(trimEnd(cur));
  return out;
}

function takeStart<S>(line: Line<S>, width: number): Line<S> {
  const out: Line<S> = [];
  let w = 0;
  for (const gl of line) {
    if (w + gl.w > width) break;
    out.push(gl);
    w += gl.w;
  }
  return out;
}

function takeEnd<S>(line: Line<S>, width: number): Line<S> {
  const out: Line<S> = [];
  let w = 0;
  for (let k = line.length - 1; k >= 0; k--) {
    const gl = line[k] as Glyph<S>;
    if (w + gl.w > width) break;
    out.unshift(gl);
    w += gl.w;
  }
  return out;
}

function truncateLine<S>(line: Line<S>, width: number, mode: TextWrap): Line<S> {
  if (lineWidth(line) <= width) return line;
  if (width <= 0) return [];
  const sample = line[0] as Glyph<S>;
  const ellipsis = (style: S): Glyph<S> => ({ g: '…', w: 1, style });
  if (width === 1) return [ellipsis(sample.style)];
  if (mode === 'truncate-start') {
    const tail = takeEnd(line, width - 1);
    return [ellipsis((tail[0] ?? sample).style), ...tail];
  }
  if (mode === 'truncate-middle') {
    const leftW = Math.ceil((width - 1) / 2);
    const head = takeStart(line, leftW);
    const tail = takeEnd(line, width - 1 - lineWidth(head));
    return [...head, ellipsis((head[head.length - 1] ?? sample).style), ...tail];
  }
  const head = trimEnd(takeStart(line, width - 1));
  return [...head, ellipsis((head[head.length - 1] ?? sample).style)];
}

/** Lay out hard lines into a box of `width` columns. */
export function layoutLines<S>(lines: readonly Line<S>[], width: number, mode: TextWrap): Line<S>[] {
  const w = Math.max(0, Math.floor(width));
  const out: Line<S>[] = [];
  for (const line of lines) {
    if (mode === 'wrap') out.push(...(w === 0 ? [[]] : wrapLine(line, w)));
    else out.push(truncateLine(line, w, mode));
  }
  return out;
}

/** Widest hard line, i.e. the natural (unwrapped) width. */
export function naturalWidth<S>(lines: readonly Line<S>[]): number {
  let max = 0;
  for (const l of lines) max = Math.max(max, lineWidth(l));
  return max;
}

/** Plain-string convenience: wrap or truncate `text` to `width` columns. */
export function wrapText(text: string, width: number, mode: TextWrap = 'wrap'): string[] {
  const lines = layoutLines(toGlyphLines([{ text, style: null }]), width, mode);
  return lines.map((l) => l.map((gl) => gl.g).join(''));
}

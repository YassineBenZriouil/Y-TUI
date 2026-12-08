import { Attr, type CellBuffer } from './buffer.js';
import { DEFAULT_COLOR, toHex, type PackedColor } from './color.js';

export interface SvgOptions {
  /** Font size in px. Default 14. */
  fontSize?: number | undefined;
  /** CSS font stack. */
  fontFamily?: string | undefined;
  /** Draw a window frame with a title bar. Default true. */
  chrome?: boolean | undefined;
  /** Title shown in the window frame. */
  title?: string | undefined;
  /** Space around the terminal grid, in px. Default 16 (0 without chrome). */
  padding?: number | undefined;
  /** Colour of "default" backgrounds. Default '#000000'. */
  background?: string | undefined;
  /** Colour of "default" foregrounds. Default '#ffffff'. */
  foreground?: string | undefined;
  /** Window frame colour. Default '#0a0a0a'. */
  frameColor?: string | undefined;
  /** Window frame border colour. Default '#2a2a2a'. */
  frameBorder?: string | undefined;
}

const FONT = "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function n(v: number): string {
  return String(Math.round(v * 100) / 100);
}

// Box-drawing arms: [up, right, down, left]; 1 light, 2 heavy, 3 double.
const ARMS: Readonly<Record<string, readonly [number, number, number, number]>> = {
  '─': [0, 1, 0, 1], '│': [1, 0, 1, 0], '┌': [0, 1, 1, 0], '┐': [0, 0, 1, 1], '└': [1, 1, 0, 0], '┘': [1, 0, 0, 1],
  '├': [1, 1, 1, 0], '┤': [1, 0, 1, 1], '┬': [0, 1, 1, 1], '┴': [1, 1, 0, 1], '┼': [1, 1, 1, 1],
  '━': [0, 2, 0, 2], '┃': [2, 0, 2, 0], '┏': [0, 2, 2, 0], '┓': [0, 0, 2, 2], '┗': [2, 2, 0, 0], '┛': [2, 0, 0, 2],
  '┣': [2, 2, 2, 0], '┫': [2, 0, 2, 2], '┳': [0, 2, 2, 2], '┻': [2, 2, 0, 2], '╋': [2, 2, 2, 2],
  '╴': [0, 0, 0, 1], '╵': [1, 0, 0, 0], '╶': [0, 1, 0, 0], '╷': [0, 0, 1, 0],
  '═': [0, 3, 0, 3], '║': [3, 0, 3, 0], '╔': [0, 3, 3, 0], '╗': [0, 0, 3, 3], '╚': [3, 3, 0, 0], '╝': [3, 0, 0, 3],
};

const ROUNDED: Readonly<Record<string, 'tl' | 'tr' | 'br' | 'bl'>> = { '╭': 'tl', '╮': 'tr', '╯': 'br', '╰': 'bl' };

interface Geo {
  x: number;
  y: number;
  w: number;
  h: number;
  sw: number;
}

function boxDrawing(ch: string, g: Geo, fill: string, opacity: string): string | null {
  const { x, y, w, h, sw } = g;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const round = ROUNDED[ch];
  if (round !== undefined) {
    const r = Math.min(w, h) / 2;
    let d = '';
    if (round === 'tl') d = `M${n(cx)} ${n(y + h)}V${n(cy + r)}A${n(r)} ${n(r)} 0 0 1 ${n(cx + r)} ${n(cy)}H${n(x + w)}`;
    if (round === 'tr') d = `M${n(x)} ${n(cy)}H${n(cx - r)}A${n(r)} ${n(r)} 0 0 1 ${n(cx)} ${n(cy + r)}V${n(y + h)}`;
    if (round === 'br') d = `M${n(cx)} ${n(y)}V${n(cy - r)}A${n(r)} ${n(r)} 0 0 1 ${n(cx - r)} ${n(cy)}H${n(x)}`;
    if (round === 'bl') d = `M${n(cx)} ${n(y)}V${n(cy - r)}A${n(r)} ${n(r)} 0 0 0 ${n(cx + r)} ${n(cy)}H${n(x + w)}`;
    return `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${n(sw)}"${opacity}/>`;
  }
  const arms = ARMS[ch];
  if (arms === undefined) return null;
  const rects: string[] = [];
  const rect = (rx: number, ry: number, rw: number, rh: number): void => {
    // Arms reaching a cell edge overlap the neighbour slightly to hide seams.
    const ow = rx + rw >= x + w - 0.01 ? 0.35 : 0;
    const oh = ry + rh >= y + h - 0.01 ? 0.35 : 0;
    rects.push(`<rect x="${n(rx)}" y="${n(ry)}" width="${n(Math.max(0, rw) + ow)}" height="${n(Math.max(0, rh) + oh)}" fill="${fill}"${opacity}/>`);
  };
  const [up, right, down, left] = arms;
  const isDouble = arms.includes(3);
  if (isDouble) {
    const gap = sw * 1.5;
    const vd = down ? 1 : up ? -1 : 0;
    const hd = right ? 1 : left ? -1 : 0;
    const corner = vd !== 0 && hd !== 0;
    for (const o of [-gap, gap]) {
      // Where each parallel stroke stops near the centre (corners nest the strokes).
      const hx = corner ? cx + o * vd * hd : cx;
      const vy = corner ? cy + o * vd * hd : cy;
      if (right) rect(hx - sw / 2, cy + o - sw / 2, x + w - hx + sw / 2, sw);
      if (left) rect(x, cy + o - sw / 2, hx - x + sw / 2, sw);
      if (down) rect(cx + o - sw / 2, vy - sw / 2, sw, y + h - vy + sw / 2);
      if (up) rect(cx + o - sw / 2, y, sw, vy - y + sw / 2);
    }
    return rects.join('');
  }
  const width = (k: number): number => (k === 2 ? sw * 2 : sw);
  const cw = Math.max(width(up), width(down));
  const ch2 = Math.max(width(left), width(right));
  if (left) rect(x, cy - width(left) / 2, cx - x + cw / 2, width(left));
  if (right) rect(cx - cw / 2, cy - width(right) / 2, x + w - cx + cw / 2, width(right));
  if (up) rect(cx - width(up) / 2, y, width(up), cy - y + ch2 / 2);
  if (down) rect(cx - width(down) / 2, cy - ch2 / 2, width(down), y + h - cy + ch2 / 2);
  return rects.join('');
}

function blockElement(ch: string, g: Geo, fill: string, opacity: string): string | null {
  const cp = ch.codePointAt(0) ?? 0;
  const { x, y, w, h } = g;
  // A hair of overlap hides anti-aliasing seams between neighbouring cells.
  const o = 0.35;
  const r = (rx: number, ry: number, rw: number, rh: number, extra = ''): string =>
    `<rect x="${n(rx)}" y="${n(ry)}" width="${n(rw + o)}" height="${n(rh + o)}" fill="${fill}" shape-rendering="crispEdges"${opacity}${extra}/>`;
  if (cp === 0x2580) return r(x, y, w, h / 2);
  if (cp >= 0x2581 && cp <= 0x2588) {
    const k = cp - 0x2580;
    return r(x, y + h - (h * k) / 8, w, (h * k) / 8);
  }
  if (cp >= 0x2589 && cp <= 0x258f) {
    const k = 0x2590 - cp;
    return r(x, y, (w * k) / 8, h);
  }
  if (cp === 0x2590) return r(x + w / 2, y, w / 2, h);
  if (cp >= 0x2591 && cp <= 0x2593) return r(x, y, w, h, ` fill-opacity="${[0.25, 0.5, 0.75][cp - 0x2591] ?? 1}"`);
  if (cp === 0x2594) return r(x, y, w, h / 8);
  if (cp === 0x2595) return r(x + (w * 7) / 8, y, w / 8, h);
  // Quadrants U+2596..U+259F: bits TL, TR, BL, BR.
  const quads: Record<number, number> = {
    0x2596: 0b0010, 0x2597: 0b0001, 0x2598: 0b1000, 0x2599: 0b1011, 0x259a: 0b1001, 0x259b: 0b1110,
    0x259c: 0b1101, 0x259d: 0b0100, 0x259e: 0b0110, 0x259f: 0b0111,
  };
  const q = quads[cp];
  if (q !== undefined) {
    const out: string[] = [];
    if (q & 0b1000) out.push(r(x, y, w / 2, h / 2));
    if (q & 0b0100) out.push(r(x + w / 2, y, w / 2, h / 2));
    if (q & 0b0010) out.push(r(x, y + h / 2, w / 2, h / 2));
    if (q & 0b0001) out.push(r(x + w / 2, y + h / 2, w / 2, h / 2));
    return out.join('');
  }
  return null;
}

/** Render a cell buffer as a standalone SVG image. */
export function bufferToSVG(buffer: CellBuffer, options: SvgOptions = {}): string {
  const fontSize = options.fontSize ?? 14;
  const family = options.fontFamily ?? FONT;
  const chrome = options.chrome ?? true;
  const pad = options.padding ?? (chrome ? 16 : 0);
  const defBg = options.background ?? '#000000';
  const defFg = options.foreground ?? '#ffffff';
  const cw = fontSize * 0.6;
  const lh = Math.round(fontSize * 1.3);
  const sw = Math.max(1, fontSize / 13);
  const bar = chrome ? 36 : 0;
  const gridW = buffer.width * cw;
  const gridH = buffer.height * lh;
  const width = gridW + pad * 2;
  const height = gridH + pad * 2 + bar;
  const ox = pad;
  const oy = pad + bar;
  const color = (p: PackedColor, fallback: string): string => (p === DEFAULT_COLOR ? fallback : toHex(p));

  // Hyperlinks are not exported; linked text is drawn underlined instead.
  const attrAt = (j: number): number => (buffer.attrs[j] ?? 0) | ((buffer.links[j] ?? 0) !== 0 ? Attr.underline : 0);
  const bgParts: string[] = [];
  const fgParts: string[] = [];
  for (let y = 0; y < buffer.height; y++) {
    // Background runs.
    let x = 0;
    while (x < buffer.width) {
      const i = buffer.index(x, y);
      const attrs = buffer.attrs[i] ?? 0;
      const inv = (attrs & Attr.inverse) !== 0;
      const bg = color(inv ? (buffer.fg[i] ?? DEFAULT_COLOR) : (buffer.bg[i] ?? DEFAULT_COLOR), inv ? defFg : defBg);
      let x2 = x + 1;
      while (x2 < buffer.width) {
        const j = buffer.index(x2, y);
        const a2 = buffer.attrs[j] ?? 0;
        const inv2 = (a2 & Attr.inverse) !== 0;
        const bg2 = color(inv2 ? (buffer.fg[j] ?? DEFAULT_COLOR) : (buffer.bg[j] ?? DEFAULT_COLOR), inv2 ? defFg : defBg);
        if (bg2 !== bg) break;
        x2++;
      }
      if (bg !== defBg) {
        bgParts.push(`<rect x="${n(ox + x * cw)}" y="${n(oy + y * lh)}" width="${n((x2 - x) * cw + 0.5)}" height="${n(lh + 0.5)}" fill="${bg}"/>`);
      }
      x = x2;
    }
    // Foreground: vector glyphs per cell, text in runs of equal style.
    x = 0;
    while (x < buffer.width) {
      const i = buffer.index(x, y);
      const ch = buffer.chars[i] ?? ' ';
      const w = buffer.widths[i] ?? 1;
      const attrs = attrAt(i);
      const inv = (attrs & Attr.inverse) !== 0;
      const fg = color(inv ? (buffer.bg[i] ?? DEFAULT_COLOR) : (buffer.fg[i] ?? DEFAULT_COLOR), inv ? defBg : defFg);
      const opacity = attrs & Attr.dim ? ' fill-opacity="0.55"' : '';
      if (w === 0 || ch === ' ' || ch === '') {
        x++;
        continue;
      }
      if (ch === '█') {
        // Merge runs of full blocks (big headings) into one rectangle.
        let x2 = x + 1;
        while (x2 < buffer.width) {
          const j = buffer.index(x2, y);
          const a2 = attrAt(j);
          const inv2 = (a2 & Attr.inverse) !== 0;
          const fg2 = color(inv2 ? (buffer.bg[j] ?? DEFAULT_COLOR) : (buffer.fg[j] ?? DEFAULT_COLOR), inv2 ? defBg : defFg);
          if (buffer.chars[j] !== '█' || fg2 !== fg || a2 !== attrs) break;
          x2++;
        }
        fgParts.push(blockElement('█', { x: ox + x * cw, y: oy + y * lh, w: (x2 - x) * cw, h: lh, sw }, fg, opacity) ?? '');
        x = x2;
        continue;
      }
      const geo: Geo = { x: ox + x * cw, y: oy + y * lh, w: cw * w, h: lh, sw };
      const vector = boxDrawing(ch, geo, fg, opacity.replace('fill-opacity', 'opacity')) ?? blockElement(ch, geo, fg, opacity);
      if (vector !== null) {
        fgParts.push(vector);
        x += w;
        continue;
      }
      let text = ch;
      let cells = w;
      let x2 = x + w;
      if (w === 1) {
        while (x2 < buffer.width) {
          const j = buffer.index(x2, y);
          const c2 = buffer.chars[j] ?? ' ';
          const a2 = attrAt(j);
          const inv2 = (a2 & Attr.inverse) !== 0;
          const fg2 = color(inv2 ? (buffer.bg[j] ?? DEFAULT_COLOR) : (buffer.fg[j] ?? DEFAULT_COLOR), inv2 ? defBg : defFg);
          if ((buffer.widths[j] ?? 1) !== 1 || a2 !== attrs || (fg2 !== fg && c2 !== ' ')) break;
          if (ARMS[c2] !== undefined || ROUNDED[c2] !== undefined || /[▀-▟]/u.test(c2)) break;
          text += c2;
          cells++;
          x2++;
        }
      }
      const trimmed = text.replace(/ +$/u, '');
      const used = cells - (text.length - trimmed.length);
      const deco: string[] = [];
      if (attrs & Attr.underline) deco.push('underline');
      if (attrs & Attr.strikethrough) deco.push('line-through');
      const extra =
        (attrs & Attr.bold ? ' font-weight="700"' : '') +
        (attrs & Attr.italic ? ' font-style="italic"' : '') +
        (deco.length > 0 ? ` text-decoration="${deco.join(' ')}"` : '') +
        opacity;
      fgParts.push(
        `<text xml:space="preserve" x="${n(geo.x)}" y="${n(geo.y + lh * 0.76)}" fill="${fg}" textLength="${n(used * cw)}" lengthAdjust="spacingAndGlyphs"${extra}>${esc(trimmed)}</text>`,
      );
      x = x2;
    }
  }

  const frame: string[] = [];
  if (chrome) {
    const frameColor = options.frameColor ?? '#0a0a0a';
    const frameBorder = options.frameBorder ?? '#2a2a2a';
    frame.push(`<rect x="0.5" y="0.5" width="${n(width - 1)}" height="${n(height - 1)}" rx="10" fill="${frameColor}" stroke="${frameBorder}"/>`);
    frame.push(`<rect x="${n(ox)}" y="${n(oy)}" width="${n(gridW)}" height="${n(gridH)}" fill="${defBg}"/>`);
    [0, 1, 2].forEach((k) => {
      frame.push(`<circle cx="${n(pad + 6 + k * 20)}" cy="${n(pad / 2 + bar / 2)}" r="6" fill="${frameBorder}"/>`);
    });
    if (options.title !== undefined) {
      frame.push(
        `<text x="${n(width / 2)}" y="${n(pad / 2 + bar / 2 + fontSize * 0.35)}" fill="#8a8a8a" text-anchor="middle" font-size="${n(fontSize * 0.9)}">${esc(options.title)}</text>`,
      );
    }
  } else {
    frame.push(`<rect width="${n(width)}" height="${n(height)}" fill="${defBg}"/>`);
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n(width)}" height="${n(height)}" viewBox="0 0 ${n(width)} ${n(height)}" font-family="${esc(family)}" font-size="${n(fontSize)}">`,
    ...frame,
    `<g shape-rendering="crispEdges">${bgParts.join('')}</g>`,
    `<g xml:space="preserve" style="white-space:pre">${fgParts.join('')}</g>`,
    '</svg>',
  ].join('\n');
}

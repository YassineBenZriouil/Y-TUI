import { blend, DEFAULT_COLOR, type PackedColor, type RGBA } from './color.js';
import { graphemes, graphemeWidth } from './width.js';

/** Attribute bit flags stored per cell. */
export const Attr = {
  bold: 1,
  dim: 2,
  italic: 4,
  underline: 8,
  inverse: 16,
  strikethrough: 32,
} as const;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CellStyle {
  fg: PackedColor;
  bg: PackedColor;
  attrs: number;
  /** Hyperlink id from `CellBuffer.linkId()` (0 or undefined = no link). */
  link?: number | undefined;
}

/** A single cell as exposed by the testing API. */
export interface Cell {
  /** The grapheme drawn here; '' for the right half of a wide character. */
  char: string;
  /** 1 for normal, 2 for the left half of a wide character, 0 for the right half. */
  width: 0 | 1 | 2;
  fg: PackedColor;
  bg: PackedColor;
  attrs: number;
  /** OSC 8 hyperlink target, or null. */
  href: string | null;
}

export function intersect(a: Rect, b: Rect): Rect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const r = Math.min(a.x + a.width, b.x + b.width);
  const bt = Math.min(a.y + a.height, b.y + b.height);
  return { x, y, width: Math.max(0, r - x), height: Math.max(0, bt - y) };
}

export function contains(r: Rect, x: number, y: number): boolean {
  return x >= r.x && y >= r.y && x < r.x + r.width && y < r.y + r.height;
}

/** A grid of terminal cells. */
export class CellBuffer {
  readonly width: number;
  readonly height: number;
  readonly chars: string[];
  readonly widths: Uint8Array;
  readonly fg: Int32Array;
  readonly bg: Int32Array;
  readonly attrs: Uint8Array;
  /** Per-cell hyperlink id (0 = none); ids index `linkUrls` (1-based). */
  readonly links: Uint32Array;
  /** Hyperlink URLs by id - 1. */
  readonly linkUrls: string[] = [];
  private readonly linkIds = new Map<string, number>();
  /** Colour assumed under "default" cells when blending translucent fills. */
  baseBg: PackedColor = 0x000000;
  baseFg: PackedColor = 0xffffff;

  constructor(width: number, height: number) {
    this.width = Math.max(0, Math.floor(width));
    this.height = Math.max(0, Math.floor(height));
    const n = this.width * this.height;
    this.chars = new Array<string>(n).fill(' ');
    this.widths = new Uint8Array(n).fill(1);
    this.fg = new Int32Array(n).fill(DEFAULT_COLOR);
    this.bg = new Int32Array(n).fill(DEFAULT_COLOR);
    this.attrs = new Uint8Array(n);
    this.links = new Uint32Array(n);
  }

  /** Intern a hyperlink URL and return its id (0 for an empty URL). */
  linkId(url: string | undefined): number {
    if (url === undefined || url === '') return 0;
    let id = this.linkIds.get(url);
    if (id === undefined) {
      this.linkUrls.push(url);
      id = this.linkUrls.length;
      this.linkIds.set(url, id);
    }
    return id;
  }

  /** The hyperlink URL of the cell at index `i`, or undefined. */
  hrefAt(i: number): string | undefined {
    const id = this.links[i] ?? 0;
    return id === 0 ? undefined : this.linkUrls[id - 1];
  }

  get bounds(): Rect {
    return { x: 0, y: 0, width: this.width, height: this.height };
  }

  index(x: number, y: number): number {
    return y * this.width + x;
  }

  cell(x: number, y: number): Cell | undefined {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return undefined;
    const i = this.index(x, y);
    return {
      char: this.chars[i] ?? ' ',
      width: (this.widths[i] ?? 1) as 0 | 1 | 2,
      fg: this.fg[i] ?? DEFAULT_COLOR,
      bg: this.bg[i] ?? DEFAULT_COLOR,
      attrs: this.attrs[i] ?? 0,
      href: this.hrefAt(i) ?? null,
    };
  }

  /** Replace whatever wide character covers (x, y) with spaces, keeping colours. */
  private breakWide(x: number, y: number): void {
    const i = this.index(x, y);
    const w = this.widths[i];
    if (w === 0 && x > 0) {
      this.chars[i - 1] = ' ';
      this.widths[i - 1] = 1;
      this.links[i - 1] = 0;
      this.chars[i] = ' ';
      this.widths[i] = 1;
      this.links[i] = 0;
    } else if (w === 2) {
      this.chars[i] = ' ';
      this.widths[i] = 1;
      this.links[i] = 0;
      if (x + 1 < this.width) {
        this.chars[i + 1] = ' ';
        this.widths[i + 1] = 1;
        this.links[i + 1] = 0;
      }
    }
  }

  /**
   * Write one grapheme at (x, y) with a style. `bg` of DEFAULT keeps the
   * existing background (text is transparent over boxes). Returns the number
   * of columns advanced.
   */
  put(x: number, y: number, g: string, w: 0 | 1 | 2, style: CellStyle, clip: Rect): number {
    if (w === 0) return 0;
    if (y < clip.y || y >= clip.y + clip.height) return w;
    if (x < clip.x || x >= clip.x + clip.width) return w;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return w;
    let char = g;
    let width: 1 | 2 = w;
    if (w === 2 && (x + 1 >= clip.x + clip.width || x + 1 >= this.width)) {
      char = ' ';
      width = 1;
    }
    this.breakWide(x, y);
    if (width === 2) this.breakWide(x + 1, y);
    const i = this.index(x, y);
    this.chars[i] = char;
    this.widths[i] = width;
    this.fg[i] = style.fg;
    if (style.bg !== DEFAULT_COLOR) this.bg[i] = style.bg;
    this.attrs[i] = style.attrs;
    this.links[i] = style.link ?? 0;
    if (width === 2) {
      this.chars[i + 1] = '';
      this.widths[i + 1] = 0;
      // Both halves of a wide character show the same colours in a terminal.
      this.fg[i + 1] = style.fg;
      this.bg[i + 1] = this.bg[i] ?? DEFAULT_COLOR;
      this.attrs[i + 1] = style.attrs;
      this.links[i + 1] = style.link ?? 0;
    }
    return w;
  }

  /** Write a string starting at (x, y); returns the columns used. */
  write(x: number, y: number, text: string, style: CellStyle, clip: Rect = this.bounds): number {
    let cx = x;
    for (const g of graphemes(text)) cx += this.put(cx, y, g, graphemeWidth(g), style, clip);
    return cx - x;
  }

  /**
   * Fill a rectangle's background. Opaque colours replace the background and
   * clear the characters; translucent colours blend over what is already
   * there (characters and foreground are tinted too, like a scrim).
   */
  fill(rect: Rect, color: RGBA, clip: Rect = this.bounds): void {
    const r = intersect(intersect(rect, clip), this.bounds);
    if (r.width <= 0 || r.height <= 0 || color.a <= 0) return;
    const opaque = color.a >= 1;
    const packed = (color.r << 16) | (color.g << 8) | color.b;
    for (let y = r.y; y < r.y + r.height; y++) {
      if (opaque) {
        // Wide characters straddling the fill edge must be broken first.
        this.breakWide(r.x, y);
        this.breakWide(r.x + r.width - 1, y);
      }
      for (let x = r.x; x < r.x + r.width; x++) {
        const i = this.index(x, y);
        if (opaque) {
          this.chars[i] = ' ';
          this.widths[i] = 1;
          this.bg[i] = packed;
          this.fg[i] = DEFAULT_COLOR;
          this.attrs[i] = 0;
          this.links[i] = 0;
        } else {
          this.bg[i] = blend(this.bg[i] ?? DEFAULT_COLOR, color, this.baseBg);
          this.fg[i] = blend(this.fg[i] ?? DEFAULT_COLOR, color, this.baseFg);
        }
      }
    }
  }

  clone(): CellBuffer {
    const b = new CellBuffer(this.width, this.height);
    for (let i = 0; i < this.chars.length; i++) b.chars[i] = this.chars[i] ?? ' ';
    b.widths.set(this.widths);
    b.fg.set(this.fg);
    b.bg.set(this.bg);
    b.attrs.set(this.attrs);
    b.links.set(this.links);
    for (const url of this.linkUrls) b.linkId(url);
    b.baseBg = this.baseBg;
    b.baseFg = this.baseFg;
    return b;
  }

  /** Plain-text rendering of the buffer, one line per row, trailing spaces trimmed. */
  toString(): string {
    const lines: string[] = [];
    for (let y = 0; y < this.height; y++) {
      let line = '';
      for (let x = 0; x < this.width; x++) line += this.chars[this.index(x, y)] ?? ' ';
      lines.push(line.replace(/\s+$/u, ''));
    }
    return lines.join('\n');
  }
}

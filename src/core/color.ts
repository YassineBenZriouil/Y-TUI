/** An RGBA colour with 0-255 channels and alpha in 0..1. */
export interface RGBA {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

/** How many colours the terminal can show. */
export type ColorDepth = 'truecolor' | '256' | '16' | 'none';

/** Packed 0xRRGGBB, or -1 for "terminal default". */
export type PackedColor = number;

export const DEFAULT_COLOR: PackedColor = -1;

/** The 16 ANSI colours, approximated with xterm's default palette. */
const ANSI16: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [205, 0, 0],
  [0, 205, 0],
  [205, 205, 0],
  [0, 0, 238],
  [205, 0, 205],
  [0, 205, 205],
  [229, 229, 229],
  [127, 127, 127],
  [255, 0, 0],
  [0, 255, 0],
  [255, 255, 0],
  [92, 92, 255],
  [255, 0, 255],
  [0, 255, 255],
  [255, 255, 255],
];

/** Named colours accepted in colour props (lower-case, case-insensitive). */
export const NAMED_COLORS: Readonly<Record<string, string>> = {
  black: '#000000',
  red: '#cd0000',
  green: '#00cd00',
  yellow: '#cdcd00',
  blue: '#0000ee',
  magenta: '#cd00cd',
  cyan: '#00cdcd',
  white: '#e5e5e5',
  gray: '#7f7f7f',
  grey: '#7f7f7f',
  brightblack: '#7f7f7f',
  brightred: '#ff0000',
  brightgreen: '#00ff00',
  brightyellow: '#ffff00',
  brightblue: '#5c5cff',
  brightmagenta: '#ff00ff',
  brightcyan: '#00ffff',
  brightwhite: '#ffffff',
  orange: '#ff8c00',
  purple: '#800080',
  pink: '#ffc0cb',
};

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHex(hex: string): RGBA | undefined {
  const h = hex.slice(1);
  if (!/^[0-9a-f]+$/i.test(h)) return undefined;
  if (h.length === 3 || h.length === 4) {
    const [r, g, b, a] = h.split('').map((c) => parseInt(c + c, 16));
    if (r === undefined || g === undefined || b === undefined) return undefined;
    return { r, g, b, a: a === undefined ? 1 : a / 255 };
  }
  if (h.length === 6 || h.length === 8) {
    const n = (i: number): number => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  return undefined;
}

function parseFunctional(value: string): RGBA | undefined {
  const m = /^rgba?\(\s*([^)]*)\)$/i.exec(value);
  if (!m) return undefined;
  const parts = (m[1] ?? '').split(/[\s,/]+/).filter((p) => p.length > 0);
  if (parts.length < 3 || parts.length > 4) return undefined;
  const nums = parts.map((p, i) => {
    if (p.endsWith('%')) return (parseFloat(p) / 100) * (i < 3 ? 255 : 1);
    return parseFloat(p);
  });
  if (nums.some((n) => Number.isNaN(n))) return undefined;
  const [r = 0, g = 0, b = 0, a = 1] = nums;
  return { r: clampByte(r), g: clampByte(g), b: clampByte(b), a: Math.max(0, Math.min(1, a)) };
}

/**
 * Parse a literal colour: `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb(r, g, b)`,
 * `rgba(r, g, b, a)`, a named colour or `transparent`. Returns undefined when
 * the string is not a colour literal (it may still be a theme token).
 */
export function parseColor(value: string): RGBA | undefined {
  const v = value.trim();
  if (v.startsWith('#')) return parseHex(v);
  if (/^rgba?\(/i.test(v)) return parseFunctional(v);
  const lower = v.toLowerCase();
  if (lower === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const named = NAMED_COLORS[lower];
  return named === undefined ? undefined : parseHex(named);
}

export function pack(c: RGBA): PackedColor {
  return (clampByte(c.r) << 16) | (clampByte(c.g) << 8) | clampByte(c.b);
}

export function unpack(p: PackedColor): [number, number, number] {
  return [(p >> 16) & 0xff, (p >> 8) & 0xff, p & 0xff];
}

export function toHex(p: PackedColor): string {
  return `#${p.toString(16).padStart(6, '0')}`;
}

/** Blend `top` (with alpha) over packed `base`. */
export function blend(base: PackedColor, top: RGBA, fallbackBase: PackedColor): PackedColor {
  const [br, bg, bb] = unpack(base === DEFAULT_COLOR ? fallbackBase : base);
  const a = top.a;
  return pack({ r: br + (top.r - br) * a, g: bg + (top.g - bg) * a, b: bb + (top.b - bb) * a, a: 1 });
}

/** Linear interpolation between colours, `t` in 0..1. */
export function mix(from: RGBA, to: RGBA, t: number): RGBA {
  return {
    r: from.r + (to.r - from.r) * t,
    g: from.g + (to.g - from.g) * t,
    b: from.b + (to.b - from.b) * t,
    a: from.a + (to.a - from.a) * t,
  };
}

/** Colour at position `t` (0..1) along a multi-stop gradient. */
export function gradientAt(stops: readonly RGBA[], t: number): RGBA {
  const first = stops[0];
  if (first === undefined) return { r: 0, g: 0, b: 0, a: 0 };
  if (stops.length === 1) return first;
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const i = Math.min(Math.floor(scaled), stops.length - 2);
  return mix(stops[i] ?? first, stops[i + 1] ?? first, scaled - i);
}

function dist2(r: number, g: number, b: number, c: readonly [number, number, number]): number {
  // Weighted ("redmean"-ish) distance, good enough for palette matching.
  const dr = r - c[0];
  const dg = g - c[1];
  const db = b - c[2];
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
}

const CUBE = [0, 95, 135, 175, 215, 255];

/** Nearest xterm-256 palette index for an RGB colour. */
export function rgbTo256(r: number, g: number, b: number): number {
  const cubeIndex = (v: number): number => {
    let best = 0;
    for (let i = 1; i < CUBE.length; i++) {
      if (Math.abs((CUBE[i] ?? 0) - v) < Math.abs((CUBE[best] ?? 0) - v)) best = i;
    }
    return best;
  };
  const ri = cubeIndex(r);
  const gi = cubeIndex(g);
  const bi = cubeIndex(b);
  const cube: [number, number, number] = [CUBE[ri] ?? 0, CUBE[gi] ?? 0, CUBE[bi] ?? 0];
  const cubeCode = 16 + 36 * ri + 6 * gi + bi;
  const avg = (r + g + b) / 3;
  const grayIndex = Math.max(0, Math.min(23, Math.round((avg - 8) / 10)));
  const grayValue = 8 + grayIndex * 10;
  const gray: [number, number, number] = [grayValue, grayValue, grayValue];
  return dist2(r, g, b, gray) < dist2(r, g, b, cube) ? 232 + grayIndex : cubeCode;
}

/** Nearest ANSI-16 index (0-15) for an RGB colour. */
export function rgbTo16(r: number, g: number, b: number): number {
  let best = 0;
  let bestD = Infinity;
  ANSI16.forEach((c, i) => {
    const d = dist2(r, g, b, c);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** SGR parameter list for a foreground (or background) colour at a depth. */
export function sgrColor(p: PackedColor, depth: ColorDepth, background: boolean): string {
  if (p === DEFAULT_COLOR || depth === 'none') return background ? '49' : '39';
  const [r, g, b] = unpack(p);
  if (depth === 'truecolor') return `${background ? 48 : 38};2;${r};${g};${b}`;
  if (depth === '256') return `${background ? 48 : 38};5;${rgbTo256(r, g, b)}`;
  const i = rgbTo16(r, g, b);
  const base = i < 8 ? (background ? 40 : 30) + i : (background ? 100 : 90) + i - 8;
  return String(base);
}

/** Minimal environment shape used for colour detection. */
export type ColorEnv = Readonly<Record<string, string | undefined>>;

/**
 * Detect the colour depth from the environment, following common conventions:
 * NO_COLOR, FORCE_COLOR, COLORTERM, TERM_PROGRAM and TERM.
 */
export function detectColorDepth(env: ColorEnv, isTTY = true): ColorDepth {
  const force = env.FORCE_COLOR;
  if (force !== undefined && force !== '') {
    if (force === '0' || force === 'false') return 'none';
    if (force === '1') return '16';
    if (force === '2') return '256';
    return 'truecolor';
  }
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return 'none';
  if (!isTTY) return 'none';
  const term = (env.TERM ?? '').toLowerCase();
  if (term === 'dumb') return 'none';
  const colorterm = (env.COLORTERM ?? '').toLowerCase();
  if (colorterm === 'truecolor' || colorterm === '24bit') return 'truecolor';
  const program = env.TERM_PROGRAM ?? '';
  if (['iTerm.app', 'WezTerm', 'vscode', 'ghostty', 'Hyper', 'Tabby', 'rio'].includes(program)) return 'truecolor';
  if (env.WT_SESSION !== undefined) return 'truecolor';
  if (term.includes('truecolor') || term.includes('24bit') || term === 'xterm-kitty' || term === 'xterm-ghostty' || term === 'alacritty' || term.startsWith('wezterm')) return 'truecolor';
  if (term.includes('256')) return '256';
  if (term.length > 0) return '16';
  return env.CI === undefined ? '16' : 'none';
}

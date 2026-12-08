/**
 * Pixel art for Bit, the Y-TUI mascot: a small retro CRT workstation.
 *
 * Art is drawn on a pixel grid and encoded two pixels per terminal cell with
 * the half blocks (U+2580, U+2584) or the full block (U+2588), so every pixel
 * is roughly square. Palette keys:
 *
 * - `.` transparent
 * - `B` body (the monitor case)
 * - `S` screen
 * - `F` face (eyes, mouth, scan line)
 * - `M` detail (the power LED)
 *
 * Face parts are stamped on top of the screen: in a sprite `#` paints a face
 * pixel and `.` leaves the screen showing.
 */

export type MascotSize = 'sm' | 'md' | 'lg';

/** Eye shapes. Each size can leave some out; they fall back to `open`. */
export type EyeShape = 'open' | 'blink' | 'happy' | 'sad' | 'wide' | 'sleep' | 'lookL' | 'lookR' | 'down';
/** Mouth shapes. `bar` is generated (the loading strip). */
export type MouthShape = 'idle' | 'smile' | 'grin' | 'frown' | 'o' | 'flat' | 'sleep' | 'bar';

/** A sprite for the left eye. The right eye is its mirror image unless `r` is given. */
export type EyeSprite = readonly string[] | { readonly l: readonly string[]; readonly r: readonly string[] };

export interface Rig {
  /** The full pixel frame. Each row has the same length; the height is even. */
  readonly frame: readonly string[];
  /** Top-left pixel of the left and right eye boxes. */
  readonly eyeL: readonly [number, number];
  readonly eyeR: readonly [number, number];
  readonly eyes: Partial<Record<EyeShape, EyeSprite>> & { readonly open: EyeSprite };
  /** Top-left pixel of the mouth box. */
  readonly mouthAt: readonly [number, number];
  /** Width of the mouth box, in pixels (used by the generated `bar`). */
  readonly mouthWidth: number;
  /** Row inside the mouth box where the loading bar runs. */
  readonly barRow: number;
  readonly mouths: Partial<Record<MouthShape, readonly string[]>> & { readonly idle: readonly string[] };
}

const sm: Rig = {
  frame: [
    '.BBBBBBBBBB.',
    'BBSSSSSSSSBB',
    'BSSSSSSSSSSB',
    'BSSSSSSSSSSB',
    'BSSSSSSSSSSB',
    'BBSSSSSSSSBB',
    'BBMBBBBBBBBB',
    '.BBBBBBBBBB.',
  ],
  eyeL: [2, 2],
  eyeR: [7, 2],
  eyes: {
    open: ['.#.', '.#.'],
    blink: ['...', '###'],
    happy: ['.#.', '#.#'],
    sad: ['..#', '.#.'],
    wide: ['.##', '.##'],
    sleep: ['...', '###'],
    lookL: { l: ['#..', '#..'], r: ['#..', '#..'] },
    lookR: { l: ['..#', '..#'], r: ['..#', '..#'] },
    down: ['...', '.#.'],
  },
  mouthAt: [4, 4],
  mouthWidth: 4,
  barRow: 0,
  mouths: {
    idle: ['.##.'],
    smile: ['.##.'],
    grin: ['####'],
    frown: ['.##.'],
    o: ['.##.'],
    flat: ['..##'],
    sleep: ['.#..'],
  },
};

const md: Rig = {
  frame: [
    '.BBBBBBBBBBBBBB.',
    'BBSSSSSSSSSSSSBB',
    'BSSSSSSSSSSSSSSB',
    'BSSSSSSSSSSSSSSB',
    'BSSSSSSSSSSSSSSB',
    'BSSSSSSSSSSSSSSB',
    'BSSSSSSSSSSSSSSB',
    'BSSSSSSSSSSSSSSB',
    'BBSSSSSSSSSSSSBB',
    'BBBBBBBBBBBBBBBB',
    'BBMBBBBBBSSSSSBB',
    '.BBBBBBBBBBBBBB.',
  ],
  eyeL: [3, 2],
  eyeR: [9, 2],
  eyes: {
    open: ['....', '.##.', '.##.'],
    blink: ['....', '....', '####'],
    happy: ['.##.', '#..#', '....'],
    sad: ['...#', '..#.', '.##.'],
    wide: ['.##.', '.##.', '.##.'],
    sleep: ['....', '....', '####'],
    lookL: { l: ['....', '##..', '##..'], r: ['....', '##..', '##..'] },
    lookR: { l: ['....', '..##', '..##'], r: ['....', '..##', '..##'] },
    down: ['....', '....', '.##.'],
  },
  mouthAt: [5, 6],
  mouthWidth: 6,
  barRow: 1,
  mouths: {
    idle: ['#....#', '.####.'],
    smile: ['#....#', '.####.'],
    grin: ['######', '.####.'],
    frown: ['.####.', '#....#'],
    o: ['..##..', '..##..'],
    flat: ['......', '..####'],
    sleep: ['......', '..##..'],
  },
};

const lg: Rig = {
  frame: [
    '.BBBBBBBBBBBBBBBBBBBBBB.',
    'BBBSSSSSSSSSSSSSSSSSSBBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBSSSSSSSSSSSSSSSSSSSSBB',
    'BBBSSSSSSSSSSSSSSSSSSBBB',
    'BBBBBBBBBBBBBBBBBBBBBBBB',
    'BBBMBBBBBBBBBBSSSSSSSBBB',
    'BBBBBBBBBBBBBBBBBBBBBBBB',
    '.BBBBBBBBBBBBBBBBBBBBBB.',
    '..BBBB............BBBB..',
  ],
  eyeL: [4, 2],
  eyeR: [14, 2],
  eyes: {
    open: ['......', '......', '..##..', '..##..', '..##..'],
    blink: ['......', '......', '......', '......', '.####.'],
    happy: ['......', '..##..', '.#..#.', '#....#', '......'],
    sad: ['....##', '..##..', '......', '..##..', '..##..'],
    wide: ['..##..', '.#..#.', '.#..#.', '.#..#.', '..##..'],
    sleep: ['......', '......', '......', '#....#', '.####.'],
    lookL: { l: ['......', '......', '##....', '##....', '##....'], r: ['......', '......', '##....', '##....', '##....'] },
    lookR: { l: ['......', '......', '....##', '....##', '....##'], r: ['......', '......', '....##', '....##', '....##'] },
    down: ['......', '......', '......', '..##..', '..##..'],
  },
  mouthAt: [8, 8],
  mouthWidth: 8,
  barRow: 1,
  mouths: {
    idle: ['........', '.#....#.', '..####..'],
    smile: ['#......#', '.#....#.', '..####..'],
    grin: ['.######.', '.######.', '..####..'],
    frown: ['........', '..####..', '.#....#.'],
    o: ['...##...', '..#..#..', '...##...'],
    flat: ['........', '....###.', '........'],
    sleep: ['........', '...##...', '........'],
  },
};

export const RIGS: Readonly<Record<MascotSize, Rig>> = { sm, md, lg };

/** A face: the eye shape for each eye and the mouth. */
export interface Face {
  readonly l: EyeShape;
  readonly r: EyeShape;
  readonly mouth: MouthShape;
  /** Frame of the loading bar, when `mouth` is `bar`. */
  readonly bar?: number | undefined;
}

function mirror(rows: readonly string[]): string[] {
  return rows.map((row) => row.split('').reverse().join(''));
}

function eyeRows(rig: Rig, shape: EyeShape, side: 'l' | 'r'): readonly string[] {
  const sprite = rig.eyes[shape] ?? rig.eyes.open;
  if ('l' in sprite) return sprite[side];
  return side === 'l' ? sprite : mirror(sprite);
}

function barRows(rig: Rig, frame: number): string[] {
  const w = rig.mouthWidth;
  const seg = Math.max(2, Math.round(w / 3));
  const period = w + seg;
  const head = frame % period;
  let row = '';
  for (let x = 0; x < w; x += 1) row += x <= head && x > head - seg ? '#' : '.';
  const rows: string[] = [];
  for (let y = 0; y <= rig.barRow; y += 1) rows.push(y === rig.barRow ? row : '.'.repeat(w));
  return rows;
}

function stamp(grid: string[][], sprite: readonly string[], [ox, oy]: readonly [number, number]): void {
  sprite.forEach((line, y) => {
    line.split('').forEach((ch, x) => {
      const row = grid[oy + y];
      if (ch === '#' && row?.[ox + x] === 'S') row[ox + x] = 'F';
    });
  });
}

/** Compose the pixel grid for a face at a size. Pure and deterministic. */
export function composeFace(size: MascotSize, face: Face): string[] {
  const rig = RIGS[size];
  const grid = rig.frame.map((row) => row.split(''));
  stamp(grid, eyeRows(rig, face.l, 'l'), rig.eyeL);
  stamp(grid, eyeRows(rig, face.r, 'r'), rig.eyeR);
  const mouth = face.mouth === 'bar' ? barRows(rig, face.bar ?? 0) : (rig.mouths[face.mouth] ?? rig.mouths.idle);
  stamp(grid, mouth, rig.mouthAt);
  return grid.map((row) => row.join(''));
}

/** One run of identical cells in an encoded row. */
export interface Run {
  readonly text: string;
  /** Palette key of the upper pixel (the glyph colour), or null when blank. */
  readonly fg: string | null;
  /** Palette key of the lower pixel (the cell background), or null when transparent. */
  readonly bg: string | null;
}

/**
 * Encode a pixel grid as rows of cell runs, two pixel rows per cell row:
 * same colour top and bottom is `█`, otherwise `▀` over a background, or `▄`
 * when only the lower pixel is set.
 */
export function encode(grid: readonly string[]): Run[][] {
  const out: Run[][] = [];
  for (let y = 0; y < grid.length; y += 2) {
    const top = grid[y] ?? '';
    const bottom = grid[y + 1] ?? '';
    const runs: Run[] = [];
    for (let x = 0; x < top.length; x += 1) {
      const a = top[x] ?? '.';
      const b = bottom[x] ?? '.';
      let cell: Run;
      if (a === '.' && b === '.') cell = { text: ' ', fg: null, bg: null };
      else if (a === b) cell = { text: '█', fg: a, bg: null };
      else if (a === '.') cell = { text: '▄', fg: b, bg: null };
      else cell = { text: '▀', fg: a, bg: b === '.' ? null : b };
      const last = runs[runs.length - 1];
      if (last?.fg === cell.fg && last.bg === cell.bg) {
        runs[runs.length - 1] = { ...last, text: last.text + cell.text };
      } else {
        runs.push(cell);
      }
    }
    out.push(runs);
  }
  return out;
}

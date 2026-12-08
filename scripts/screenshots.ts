/**
 * Regenerate the README screenshots: `npm run screenshots`.
 *
 * Renders the gallery example headlessly with `renderTest` (no terminal, no window), lets the boot
 * sequence finish on the virtual clock, presses keys to reach each section, advances the clock so
 * typed text and Bit's reactions settle, exports SVG, then rasterises it to a 2x PNG with Playwright's
 * chrome-headless-shell (a dev convenience: no new dependency, run `npx playwright install
 * chromium-headless-shell` once if it is missing). PNGs go to docs/screenshots/.
 *
 * Options: `--only name1,name2` renders a subset, `--keep-svg` also writes the SVGs next to the PNGs.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { ybzLight } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';
import Gallery from '../examples/gallery.js';

/** Keys to press (gallery: 1-9 and 0 jump to sections, t cycles the theme), or virtual ms to advance. */
type Step = readonly string[] | number;

interface Shot {
  /** File name without extension. */
  name: string;
  /**
   * Run in order after the first frame. The gallery boots first (about 1.7 s; any key skips it,
   * so start with `BOOT`), and typed text needs an advance after navigation (`SETTLE`). Keep the
   * time since the last key under 30 s or Bit falls asleep.
   */
  steps: readonly Step[];
  /** Start in YBZ light instead of dark. */
  light?: boolean | undefined;
  /** Render with reduced motion. */
  reducedMotion?: boolean | undefined;
}

const COLUMNS = 120;
const ROWS = 40;

// Never press Enter on the footer credit link: in a real terminal it runs `open`.
// Boot runs about 1.7 s; section switch: 0.6 s thinking, then the title and Bit's line type out.
// SETTLE is chosen so 530 ms cursors that mounted with the section are in their "on" phase.
const BOOT = 2000;
const SETTLE = 2200;
// The Retro console types five replies in turn (about 3.6 s).
const SETTLE_RETRO = 4300;

const SHOTS: readonly Shot[] = [
  { name: 'hero-dark', steps: [BOOT, SETTLE] },
  { name: 'hero-light', steps: [BOOT, SETTLE], light: true },
  { name: 'boot', steps: [1400] },
  { name: 'typography', steps: [BOOT, ['2'], SETTLE] },
  { name: 'layout', steps: [BOOT, ['3'], SETTLE] },
  { name: 'cards', steps: [BOOT, ['4'], SETTLE] },
  { name: 'controls', steps: [BOOT, ['5'], SETTLE] },
  { name: 'controls-light', steps: [BOOT, ['5'], SETTLE], light: true },
  { name: 'modal', steps: [BOOT, ['6'], SETTLE, ['m'], 300] },
  { name: 'toasts', steps: [BOOT, ['6'], SETTLE, ['tab', 'pagedown', 's', 'u'], 800] },
  { name: 'bit', steps: [BOOT, ['6'], SETTLE, ['tab', 'pagedown', 'e'], 1000] },
  { name: 'data', steps: [BOOT, ['7'], SETTLE] },
  { name: 'feedback', steps: [BOOT, ['8'], SETTLE] },
  { name: 'theme', steps: [BOOT, ['9'], SETTLE] },
  { name: 'theme-dusk', steps: [BOOT, ['7', 't', 't'], SETTLE] },
  { name: 'retro', steps: [BOOT, ['0'], SETTLE_RETRO] },
  { name: 'phosphor-amber', steps: [BOOT, ['0', 't', 't', 't'], SETTLE_RETRO] },
];

function findChrome(): string {
  const root = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  const candidates = existsSync(root)
    ? readdirSync(root)
        .filter((d) => d.startsWith('chromium_headless_shell-'))
        .sort()
        .reverse()
        .flatMap((d) => {
          const dir = join(root, d);
          return readdirSync(dir).map((sub) => join(dir, sub, 'chrome-headless-shell'));
        })
        .filter((p) => existsSync(p))
    : [];
  const bin = candidates[0];
  if (bin === undefined) {
    process.stderr.write(
      `screenshots: chrome-headless-shell not found under ${root}.\n` +
        'Install it once with `npx playwright install chromium-headless-shell` (macOS cache path), then rerun.\n',
    );
    process.exit(1);
  }
  return bin;
}

function svgSize(svg: string): { width: number; height: number } {
  const match = /<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/.exec(svg);
  if (match === null) throw new Error('screenshots: SVG has no width/height');
  return { width: Math.ceil(Number(match[1])), height: Math.ceil(Number(match[2])) };
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'docs', 'screenshots');
const args = process.argv.slice(2);
const onlyIndex = args.indexOf('--only');
const only = onlyIndex === -1 ? undefined : new Set((args[onlyIndex + 1] ?? '').split(','));
const keepSvg = args.includes('--keep-svg');

const chrome = findChrome();
mkdirSync(outDir, { recursive: true });
const work = mkdtempSync(join(tmpdir(), 'y-tui-shots-'));

try {
  for (const shot of SHOTS) {
    if (only !== undefined && !only.has(shot.name)) continue;
    const t = renderTest(createElement(Gallery), {
      columns: COLUMNS,
      rows: ROWS,
      reducedMotion: shot.reducedMotion === true,
      ...(shot.light === true ? { theme: ybzLight } : {}),
    });
    for (const step of shot.steps) {
      if (typeof step === 'number') t.advance(step);
      else if (step.length > 0) t.press(...step);
    }
    const svg = t.toSVG({ title: 'y-tui gallery' });
    t.unmount();

    const svgPath = join(keepSvg ? outDir : work, `${shot.name}.svg`);
    writeFileSync(svgPath, svg);
    const pngPath = join(outDir, `${shot.name}.png`);
    const { width, height } = svgSize(svg);
    execFileSync(
      chrome,
      [
        '--headless',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-device-scale-factor=2',
        '--default-background-color=00000000',
        `--window-size=${width},${height}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(svgPath).href,
      ],
      { stdio: 'ignore' },
    );
    if (!existsSync(pngPath)) throw new Error(`screenshots: chrome wrote no ${pngPath}`);
    process.stdout.write(`${shot.name}.png ${width * 2}x${height * 2}\n`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

// Spinners and toasts leave timers behind; the work is done.
process.exit(0);

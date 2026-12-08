/**
 * Regenerate the README screenshots: `npm run screenshots`.
 *
 * Renders the gallery example headlessly with `renderTest` (no terminal, no window), presses keys
 * to reach each section, exports SVG, then rasterises it to a 2x PNG with Playwright's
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

interface Shot {
  /** File name without extension. */
  name: string;
  /** Keys pressed after the first frame (gallery: 1-9 jump to sections, t cycles the theme). */
  keys: readonly string[];
  /** Start in YBZ light instead of dark. */
  light?: boolean | undefined;
}

const COLUMNS = 120;
const ROWS = 40;

// Never press Enter on the footer credit link: in a real terminal it runs `open`.
const SHOTS: readonly Shot[] = [
  { name: 'hero-dark', keys: ['1'] },
  { name: 'hero-light', keys: ['1'], light: true },
  { name: 'typography', keys: ['2'] },
  { name: 'layout', keys: ['3'] },
  { name: 'cards', keys: ['4'] },
  { name: 'controls', keys: ['5'] },
  { name: 'controls-light', keys: ['5'], light: true },
  { name: 'modal', keys: ['6', 'm'] },
  { name: 'toasts', keys: ['6', 'tab', 'pagedown', 's', 'u'] },
  { name: 'data', keys: ['7'] },
  { name: 'feedback', keys: ['8'] },
  { name: 'theme', keys: ['9'] },
  { name: 'theme-dusk', keys: ['7', 't', 't'] },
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
const work = mkdtempSync(join(tmpdir(), 'ytui-shots-'));

try {
  for (const shot of SHOTS) {
    if (only !== undefined && !only.has(shot.name)) continue;
    const t = renderTest(createElement(Gallery), {
      columns: COLUMNS,
      rows: ROWS,
      ...(shot.light === true ? { theme: ybzLight } : {}),
    });
    if (shot.keys.length > 0) t.press(...shot.keys);
    const svg = t.toSVG({ title: 'ytui gallery' });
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

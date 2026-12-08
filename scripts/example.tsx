/**
 * Run an example in the current terminal: `npm run example -- hello`.
 * Write an SVG snapshot instead (no terminal needed):
 * `npm run example -- hello --svg out.svg [--columns 80 --rows 24] [--light] [--reduced-motion]
 *   [--press tab,enter] [--advance 500] ...`.
 *
 * `--press` and `--advance` run in the order given and may repeat, so
 * `--advance 3000 --press 2 --advance 800` lets a boot finish, opens a section and
 * lets its text type out. `--advance <ms>` moves the virtual clock (`t.advance`).
 * `--reduced-motion` renders with reduced motion (in the terminal too).
 */
import { writeFileSync } from 'node:fs';
import { createElement, type ComponentType } from 'react';
import { render, ybzLight } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

const USAGE =
  'usage: npm run example -- <name> [--svg out.svg] [--columns N] [--rows N] [--light] [--reduced-motion] [--press keys] [--advance ms]\n';

const args = process.argv.slice(2);
const fail = (message: string): never => {
  process.stderr.write(`${message}\n${USAGE}`);
  process.exit(1);
};

type Step = { press: string[] } | { advance: number };

let name: string | undefined;
let svgPath: string | undefined;
let columns = 80;
let rows = 24;
let light = false;
let reducedMotion = false;
const steps: Step[] = [];

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i] ?? '';
  const value = (): string => {
    const v = args[i + 1];
    if (v === undefined) return fail(`${arg} needs a value`);
    i += 1;
    return v;
  };
  const count = (): number => {
    const n = Number(value());
    if (!Number.isFinite(n) || n < 0) return fail(`${arg} needs a non-negative number`);
    return n;
  };
  if (arg === '--svg') svgPath = value();
  else if (arg === '--columns') columns = count();
  else if (arg === '--rows') rows = count();
  else if (arg === '--light') light = true;
  else if (arg === '--reduced-motion') reducedMotion = true;
  else if (arg === '--press') steps.push({ press: value().split(',') });
  else if (arg === '--advance') steps.push({ advance: count() });
  else if (arg.startsWith('--')) fail(`unknown flag ${arg}`);
  else name ??= arg;
}

if (name === undefined || !/^[\w-]+$/.test(name)) fail('missing or invalid example name');
const exampleName = name as string;

const mod = (await import(`../examples/${exampleName}.tsx`)) as { default: ComponentType };
const element = createElement(mod.default);
const theme = light ? ybzLight : undefined;

if (svgPath !== undefined) {
  const t = renderTest(element, { columns, rows, reducedMotion, ...(theme ? { theme } : {}) });
  for (const step of steps) {
    if ('press' in step) t.press(...step.press);
    else t.advance(step.advance);
  }
  writeFileSync(svgPath, t.toSVG({ title: exampleName }));
  t.unmount();
  // Components with raw timers (outside the app clock) may still be pending; the snapshot is written.
  process.exit(0);
} else {
  if (steps.length > 0) process.stderr.write('--press and --advance only apply with --svg\n');
  // Without the flag, render() keeps auto-detecting (YTUI_REDUCED_MOTION, NO_MOTION).
  const app = render(element, { ...(reducedMotion ? { reducedMotion } : {}), ...(theme ? { theme } : {}) });
  await app.waitUntilExit();
}

/**
 * Run an example in the current terminal: `npm run example -- hello`.
 * Write an SVG snapshot instead (no terminal needed):
 * `npm run example -- hello --svg out.svg [--columns 80 --rows 24] [--light] [--press tab,enter]`.
 */
import { writeFileSync } from 'node:fs';
import { createElement, type ComponentType } from 'react';
import { render, ybzLight } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const flag = (key: string): string | undefined => {
  const i = args.indexOf(`--${key}`);
  return i === -1 ? undefined : args[i + 1];
};

if (name === undefined || !/^[\w-]+$/.test(name)) {
  process.stderr.write('usage: npm run example -- <name> [--svg out.svg] [--columns N] [--rows N] [--light] [--press keys]\n');
  process.exit(1);
}

const mod = (await import(`../examples/${name}.tsx`)) as { default: ComponentType };
const element = createElement(mod.default);
const theme = args.includes('--light') ? ybzLight : undefined;
const svgPath = flag('svg');

if (svgPath !== undefined) {
  const t = renderTest(element, {
    columns: Number(flag('columns') ?? 80),
    rows: Number(flag('rows') ?? 24),
    ...(theme ? { theme } : {}),
  });
  const keys = flag('press');
  if (keys !== undefined) t.press(...keys.split(','));
  writeFileSync(svgPath, t.toSVG({ title: name }));
  t.unmount();
} else {
  const app = render(element, theme ? { theme } : {});
  await app.waitUntilExit();
}

import type { TestCell, TestInstance } from '../../../src/testing/index.js';

/** Position of `text` in the frame; throws if missing. */
export function at(t: TestInstance, text: string): { x: number; y: number } {
  const p = t.find(text);
  if (p === undefined) throw new Error(`"${text}" not found in:\n${t.lastFrame()}`);
  return p;
}

/** Cell at (x, y); throws if out of range. */
export function cellAt(t: TestInstance, x: number, y: number): TestCell {
  const c = t.cell(x, y);
  if (c === undefined) throw new Error(`no cell at ${x},${y}`);
  return c;
}

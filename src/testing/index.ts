import * as React from 'react';
import type { ReactNode } from 'react';
import { Attr, type Cell, type CellBuffer } from '../core/buffer.js';
import { VirtualClock } from '../core/clock.js';
import { DEFAULT_COLOR, toHex } from '../core/color.js';
import type { YElement } from '../core/dom.js';
import { InputParser, type MouseButton } from '../core/input.js';
import { Renderer } from '../core/renderer.js';
import { bufferToSVG, type SvgOptions } from '../core/svg.js';
import { stringWidth } from '../core/width.js';
import { ybzDark, type Theme } from '../theme/theme.js';
import { encodeKey } from './keys.js';

export { encodeKey } from './keys.js';
export type { SvgOptions } from '../core/svg.js';

export interface RenderTestOptions {
  /** Terminal width. Default 80. */
  columns?: number | undefined;
  /** Terminal height. Default 24. */
  rows?: number | undefined;
  /** Theme. Default `ybzDark`. */
  theme?: Theme | undefined;
  /** Paint the theme background on the root. Default true. */
  fillBackground?: boolean | undefined;
  /** Treat Ctrl+C as exit (marks the instance exited). Default true. */
  exitOnCtrlC?: boolean | undefined;
  /** Render with reduced motion (animations at their end state). Default false, whatever the environment says. */
  reducedMotion?: boolean | undefined;
}

/** A cell with colours as hex strings (null = terminal default). */
export interface TestCell {
  char: string;
  width: 0 | 1 | 2;
  fg: string | null;
  bg: string | null;
  bold: boolean;
  dim: boolean;
  italic: boolean;
  underline: boolean;
  inverse: boolean;
  strikethrough: boolean;
  /** OSC 8 hyperlink target (`<Text href>`), or null. */
  href: string | null;
}

export interface MouseOptions {
  button?: MouseButton | undefined;
  shift?: boolean | undefined;
  ctrl?: boolean | undefined;
  meta?: boolean | undefined;
}

export interface TestInstance {
  /** The current frame as plain text (trailing spaces trimmed per line). */
  lastFrame(): string;
  /** The current frame's cell buffer. */
  buffer(): CellBuffer;
  /** One cell of the current frame. */
  cell(x: number, y: number): TestCell | undefined;
  /** Position of the first occurrence of `text` in the frame (cell coordinates). */
  find(text: string): { x: number; y: number } | undefined;
  /** Press keys, e.g. `press('tab')`, `press('ctrl+c')`, `press('down', 'down', 'enter')`. */
  press(...keys: string[]): void;
  /** Type text, one key event per character. */
  type(text: string): void;
  /** Paste text (bracketed paste). */
  paste(text: string): void;
  /** Feed raw terminal input bytes. */
  write(raw: string): void;
  /** Left click (press + release) at a cell. */
  click(x: number, y: number, options?: MouseOptions): void;
  mouseDown(x: number, y: number, options?: MouseOptions): void;
  mouseUp(x: number, y: number, options?: MouseOptions): void;
  /** Move the mouse to a cell (hover). */
  hover(x: number, y: number): void;
  /** Scroll the wheel at a cell; positive `deltaY` scrolls down. */
  wheel(x: number, y: number, deltaY?: number, deltaX?: number): void;
  resize(columns: number, rows: number): void;
  rerender(element: ReactNode): void;
  unmount(): void;
  /** The focused element, if any. */
  focused(): YElement | null;
  /** Run a function inside React's act() and render. */
  act(fn: () => void): void;
  /**
   * Move the virtual clock forward by `ms`, firing the app's timers and
   * animations (`useInterval`, `useTimeout`, `useAnimation`) in order, then
   * render. App time never moves on its own in `renderTest`.
   */
  advance(ms: number): void;
  /** Virtual milliseconds elapsed since the test started. */
  now(): number;
  /**
   * Wait `ms` of real time for async work (promises, raw `setTimeout`s,
   * effects outside act), advance the virtual clock by the same `ms`, then render.
   */
  flush(ms?: number): Promise<void>;
  /** The current frame as an SVG image. */
  toSVG(options?: SvgOptions): string;
  /** True once the app called exit() (or Ctrl+C). */
  readonly exited: boolean;
  /** The error passed to exit(), if any. */
  readonly exitError: unknown;
}

type ActFn = (callback: () => void) => unknown;

function runAct(fn: () => void): void {
  const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean | undefined };
  const prev = g.IS_REACT_ACT_ENVIRONMENT;
  const act = (React as unknown as { act?: ActFn }).act;
  if (act === undefined) {
    fn();
    return;
  }
  g.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    act(fn);
  } finally {
    g.IS_REACT_ACT_ENVIRONMENT = prev;
  }
}

function toTestCell(c: Cell): TestCell {
  return {
    char: c.char,
    width: c.width,
    fg: c.fg === DEFAULT_COLOR ? null : toHex(c.fg),
    bg: c.bg === DEFAULT_COLOR ? null : toHex(c.bg),
    bold: (c.attrs & Attr.bold) !== 0,
    dim: (c.attrs & Attr.dim) !== 0,
    italic: (c.attrs & Attr.italic) !== 0,
    underline: (c.attrs & Attr.underline) !== 0,
    inverse: (c.attrs & Attr.inverse) !== 0,
    strikethrough: (c.attrs & Attr.strikethrough) !== 0,
    href: c.href,
  };
}

function mouseSeq(code: number, x: number, y: number, release: boolean, o: MouseOptions): string {
  const mods = (o.shift === true ? 4 : 0) + (o.meta === true ? 8 : 0) + (o.ctrl === true ? 16 : 0);
  return `\u001B[<${code + mods};${x + 1};${y + 1}${release ? 'm' : 'M'}`;
}

function buttonCode(b: MouseButton | undefined): number {
  return b === 'middle' ? 1 : b === 'right' ? 2 : 0;
}

/**
 * Render a React element headlessly into a virtual terminal. Every
 * interaction is synchronous: it is dispatched, React work is flushed (via
 * React's `act`) and a new frame is painted before it returns. Never touches
 * the real terminal. `act` only exists in development builds of React: under
 * `NODE_ENV=production`, effects and state updates may land later, so
 * `await t.flush()` before reading the frame.
 */
export function renderTest(element: ReactNode, options: RenderTestOptions = {}): TestInstance {
  const theme = options.theme ?? ybzDark;
  let exited = false;
  let exitError: unknown;
  let pendingExit = false;
  const parser = new InputParser();
  const clock = new VirtualClock();
  const renderer = new Renderer({
    clock,
    reducedMotion: options.reducedMotion ?? false,
    columns: options.columns ?? 80,
    rows: options.rows ?? 24,
    theme,
    fillBackground: options.fillBackground ?? true,
    exitOnCtrlC: options.exitOnCtrlC ?? true,
    colorDepth: 'truecolor',
    schedule: 'manual',
    fps: 60,
    onFrame: () => undefined,
    onExit: (error?: unknown) => {
      if (exited) return;
      exited = true;
      exitError = error;
      pendingExit = true;
    },
  });

  const settle = (): void => {
    for (let i = 0; i < 20 && renderer.dirty && !renderer.isUnmounted; i++) {
      runAct(() => {
        renderer.frame();
      });
    }
    if (pendingExit && !renderer.isUnmounted) {
      pendingExit = false;
      runAct(() => {
        renderer.unmount();
      });
    }
    if (renderer.error !== undefined) {
      const e = renderer.error;
      renderer.error = undefined;
      throw e instanceof Error ? e : new Error(typeof e === 'string' ? e : JSON.stringify(e));
    }
  };

  const feed = (raw: string): void => {
    if (renderer.isUnmounted) return;
    runAct(() => {
      for (const ev of [...parser.feed(raw), ...parser.flush()]) renderer.dispatch(ev);
    });
    settle();
  };

  const advance = (ms: number): void => {
    if (!renderer.isUnmounted) {
      clock.advance(ms, (callback) => {
        if (!renderer.isUnmounted) runAct(callback);
      });
    }
    settle();
  };

  const current = (): CellBuffer => {
    if (renderer.dirty && !renderer.isUnmounted) settle();
    if (renderer.buffer === null) {
      runAct(() => {
        renderer.frame();
      });
    }
    return renderer.buffer as CellBuffer;
  };

  runAct(() => {
    renderer.render(element, true);
  });
  settle();

  const instance: TestInstance = {
    lastFrame: () => current().toString(),
    buffer: current,
    cell: (x, y) => {
      const c = current().cell(x, y);
      return c ? toTestCell(c) : undefined;
    },
    find: (text) => {
      const buf = current();
      const lines = buf.toString().split('\n');
      for (let y = 0; y < lines.length; y++) {
        const line = lines[y] ?? '';
        const idx = line.indexOf(text);
        if (idx !== -1) return { x: stringWidth(line.slice(0, idx)), y };
      }
      return undefined;
    },
    press: (...keys) => {
      for (const k of keys) feed(encodeKey(k));
    },
    type: (text) => {
      for (const ch of text) feed(ch);
    },
    paste: (text) => {
      feed(`\u001B[200~${text}\u001B[201~`);
    },
    write: feed,
    click: (x, y, o = {}) => {
      const b = buttonCode(o.button);
      feed(mouseSeq(b, x, y, false, o));
      feed(mouseSeq(b, x, y, true, o));
    },
    mouseDown: (x, y, o = {}) => {
      feed(mouseSeq(buttonCode(o.button), x, y, false, o));
    },
    mouseUp: (x, y, o = {}) => {
      feed(mouseSeq(buttonCode(o.button), x, y, true, o));
    },
    hover: (x, y) => {
      feed(mouseSeq(35, x, y, false, {}));
    },
    wheel: (x, y, deltaY = 1, deltaX = 0) => {
      const code = deltaY < 0 ? 64 : deltaY > 0 ? 65 : deltaX < 0 ? 66 : 67;
      const steps = Math.max(1, Math.abs(deltaY || deltaX));
      for (let i = 0; i < steps; i++) feed(mouseSeq(code, x, y, false, {}));
    },
    resize: (columns, rows) => {
      runAct(() => {
        renderer.resize(columns, rows);
      });
      settle();
    },
    rerender: (next) => {
      runAct(() => {
        renderer.render(next, true);
      });
      settle();
    },
    unmount: () => {
      if (renderer.isUnmounted) return;
      runAct(() => {
        renderer.unmount();
      });
    },
    focused: () => renderer.focus.focused,
    act: (fn) => {
      runAct(fn);
      settle();
    },
    advance: (ms) => {
      advance(ms);
    },
    now: () => clock.now(),
    flush: async (ms = 0) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      await new Promise((resolve) => setImmediate(resolve));
      advance(ms);
    },
    toSVG: (svgOptions = {}) =>
      bufferToSVG(current(), {
        background: theme.colors.bg,
        foreground: theme.colors.text,
        frameColor: theme.colors.surface,
        frameBorder: theme.colors.borderInput,
        ...svgOptions,
      }),
    get exited() {
      return exited;
    },
    get exitError() {
      return exitError;
    },
  };
  return instance;
}

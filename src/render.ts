import type { ReactNode } from 'react';
import { StringDecoder } from 'node:string_decoder';
import { format } from 'node:util';
import type { CellBuffer } from './core/buffer.js';
import { detectReducedMotion } from './core/clock.js';
import { detectColorDepth, type ColorDepth } from './core/color.js';
import { detectHyperlinks } from './core/hyperlinks.js';
import { InputParser } from './core/input.js';
import { ansi, diffFrames } from './core/output.js';
import { getReconciler } from './core/reconciler.js';
import { Renderer } from './core/renderer.js';
import { ybzDark, type Theme } from './theme/theme.js';

/** The subset of a writable TTY stream Y-TUI uses. */
export interface OutputStream {
  write(chunk: string): unknown;
  columns?: number | undefined;
  rows?: number | undefined;
  isTTY?: boolean | undefined;
  on(event: 'resize', listener: () => void): unknown;
  off(event: 'resize', listener: () => void): unknown;
}

/** The subset of a readable TTY stream Y-TUI uses. */
export interface InputStream {
  isTTY?: boolean | undefined;
  setRawMode?: ((mode: boolean) => unknown) | undefined;
  on(event: 'data', listener: (data: string | Uint8Array) => void): unknown;
  off(event: 'data', listener: (data: string | Uint8Array) => void): unknown;
  resume(): unknown;
  pause(): unknown;
}

/** The subset of `process` used for crash/signal handling. */
export interface ProcessLike {
  on(event: string, listener: (...args: unknown[]) => void): unknown;
  off(event: string, listener: (...args: unknown[]) => void): unknown;
  exit(code?: number): never | void;
  env: Record<string, string | undefined>;
}

export interface RenderOptions {
  /** Output stream. Default `process.stdout`. */
  stdout?: OutputStream | undefined;
  /** Input stream. Default `process.stdin`. */
  stdin?: InputStream | undefined;
  /** Error stream for crash reports. Default `process.stderr`. */
  stderr?: { write(chunk: string): unknown } | undefined;
  /** Theme. Default `ybzDark`. */
  theme?: Theme | undefined;
  /** Exit when Ctrl+C is pressed. Default true. */
  exitOnCtrlC?: boolean | undefined;
  /** Force a colour depth instead of detecting it from the environment. */
  colorDepth?: ColorDepth | undefined;
  /** Enable mouse reporting (click, hover, wheel). Default true. */
  mouse?: boolean | undefined;
  /** Use the alternate screen (full-screen app). Default true. */
  altScreen?: boolean | undefined;
  /** Paint the theme background and text colour on the root. Default true. */
  fillBackground?: boolean | undefined;
  /** Frame rate cap. Default 60. */
  fps?: number | undefined;
  /** Restore the terminal on process exit, signals and uncaught errors. Default true. */
  handleProcessEvents?: boolean | undefined;
  /** Process object used for signals and exit. Default the global `process`. */
  process?: ProcessLike | undefined;
  /**
   * Emit OSC 8 hyperlinks for `<Text href>`. Default: detected conservatively
   * from the environment (`FORCE_HYPERLINK=1` / `0` overrides).
   */
  hyperlinks?: boolean | undefined;
  /**
   * Capture `console.log/info/warn/error/debug` while the app runs so they do
   * not garble the screen, and print them after the terminal is restored
   * (log/info/debug to `stdout`, warn/error to `stderr`). Default true.
   */
  patchConsole?: boolean | undefined;
  /**
   * Make animations jump to their end state (typewriters show the full text,
   * cursors stop blinking, boot sequences are skipped). Default: detected
   * from the environment, `YTUI_REDUCED_MOTION=1` or a non-empty `NO_MOTION`
   * turn it on, `YTUI_REDUCED_MOTION=0` forces it off.
   */
  reducedMotion?: boolean | undefined;
}

const CONSOLE_METHODS = ['log', 'info', 'debug', 'warn', 'error'] as const;
type ConsoleMethod = (typeof CONSOLE_METHODS)[number];

type ConsoleFn = (...args: unknown[]) => void;

interface ConsolePatch {
  method: ConsoleMethod;
  /** What this patch replaced (updated when a patch below it is removed). */
  original: ConsoleFn;
  patched: ConsoleFn;
}

/** Patches currently installed by live `render()` instances. */
const consolePatches = new Set<ConsolePatch>();

/**
 * Swap the global console methods for capturing versions. Returns a function
 * that removes the patch (unlinking it even when another instance patched on
 * top since) and returns what was captured.
 */
function patchConsoleMethods(): () => { stream: 'stdout' | 'stderr'; text: string }[] {
  const captured: { stream: 'stdout' | 'stderr'; text: string }[] = [];
  const target = console as unknown as Record<ConsoleMethod, ConsoleFn>;
  const mine: ConsolePatch[] = [];
  for (const method of CONSOLE_METHODS) {
    const patch: ConsolePatch = {
      method,
      original: target[method],
      patched: (...args: unknown[]): void => {
        captured.push({ stream: method === 'warn' || method === 'error' ? 'stderr' : 'stdout', text: `${format(...args)}\n` });
      },
    };
    target[method] = patch.patched;
    consolePatches.add(patch);
    mine.push(patch);
  }
  return () => {
    for (const patch of mine) {
      consolePatches.delete(patch);
      if (target[patch.method] === patch.patched) {
        target[patch.method] = patch.original;
        continue;
      }
      // Someone patched on top of us: splice us out of their chain.
      for (const other of consolePatches) {
        if (other.method === patch.method && other.original === patch.patched) other.original = patch.original;
      }
    }
    return captured.splice(0);
  };
}

export interface Instance {
  /** Replace the rendered element. */
  rerender(element: ReactNode): void;
  /** Unmount the app and restore the terminal. */
  unmount(): void;
  /** Resolves when the app exits; rejects if it exited with an error. */
  waitUntilExit(): Promise<void>;
}

function describeError(error: unknown): string {
  if (error instanceof Error) return error.stack ?? error.message;
  return typeof error === 'string' ? error : JSON.stringify(error);
}

const SIGNALS: readonly [string, number][] = [
  ['SIGINT', 2],
  ['SIGTERM', 15],
  ['SIGHUP', 1],
];

/**
 * Mount a React element as a full-screen terminal app.
 *
 * ```tsx
 * const app = render(<App />);
 * await app.waitUntilExit();
 * ```
 */
export function render(element: ReactNode, options: RenderOptions = {}): Instance {
  const proc: ProcessLike = options.process ?? process;
  const stdout = options.stdout ?? process.stdout;
  const stdin = options.stdin ?? (process.stdin);
  const stderr = options.stderr ?? process.stderr;
  const depth = options.colorDepth ?? detectColorDepth(proc.env, stdout.isTTY === true);
  const useMouse = options.mouse ?? true;
  const altScreen = options.altScreen ?? true;
  const handleProcess = options.handleProcessEvents ?? true;
  const hyperlinks = options.hyperlinks ?? detectHyperlinks(proc.env, stdout.isTTY === true);
  const unpatchConsole = (options.patchConsole ?? true) ? patchConsoleMethods() : null;

  let prev: CellBuffer | null = null;
  let restored = false;
  let exiting = false;
  let resolveExit: () => void = () => undefined;
  let rejectExit: (e: unknown) => void = () => undefined;
  const exitPromise = new Promise<void>((resolve, reject) => {
    resolveExit = resolve;
    rejectExit = reject;
  });
  // Avoid an unhandled rejection when nobody awaits waitUntilExit().
  exitPromise.catch(() => undefined);

  const write = (s: string): void => {
    if (s.length > 0) stdout.write(s);
  };

  const size = (): { columns: number; rows: number } => ({
    columns: stdout.columns !== undefined && stdout.columns > 0 ? stdout.columns : 80,
    rows: stdout.rows !== undefined && stdout.rows > 0 ? stdout.rows : 24,
  });

  const initial = size();
  const renderer = new Renderer({
    columns: initial.columns,
    rows: initial.rows,
    theme: options.theme ?? ybzDark,
    fillBackground: options.fillBackground ?? true,
    exitOnCtrlC: options.exitOnCtrlC ?? true,
    colorDepth: depth,
    schedule: 'auto',
    fps: options.fps ?? 60,
    reducedMotion: options.reducedMotion ?? detectReducedMotion(proc.env),
    onFrame: (buffer) => {
      if (restored) return;
      const diff = diffFrames(prev, buffer, depth, { hyperlinks });
      prev = buffer;
      if (diff.length > 0) write(ansi.beginSync + ansi.hideCursor + diff + ansi.endSync);
    },
    onExit: (error?: unknown) => {
      exit(error);
    },
  });

  const parser = new InputParser();
  const decoder = new StringDecoder('utf8');
  let escTimer: ReturnType<typeof setTimeout> | null = null;

  const dispatchAll = (events: ReturnType<InputParser['feed']>): void => {
    if (events.length === 0) return;
    const r = getReconciler();
    r.discreteUpdates(
      () => {
        for (const ev of events) renderer.dispatch(ev);
      },
      undefined,
      undefined,
      undefined,
      undefined,
    );
  };

  const onData = (data: string | Uint8Array): void => {
    const text = typeof data === 'string' ? data : decoder.write(Buffer.from(data));
    if (escTimer) clearTimeout(escTimer);
    escTimer = null;
    dispatchAll(parser.feed(text));
    if (parser.pending) {
      escTimer = setTimeout(() => {
        escTimer = null;
        dispatchAll(parser.flush());
      }, 40);
    }
  };

  const onResize = (): void => {
    const s = size();
    prev = null; // the terminal may have reflowed: redraw everything
    renderer.resize(s.columns, s.rows);
    renderer.invalidate();
  };

  const processHandlers: [string, (...args: unknown[]) => void][] = [];

  const restore = (): void => {
    if (restored) return;
    restored = true;
    if (escTimer) clearTimeout(escTimer);
    stdin.off('data', onData);
    stdout.off('resize', onResize);
    for (const [event, handler] of processHandlers) proc.off(event, handler);
    processHandlers.length = 0;
    try {
      if (stdin.isTTY === true) stdin.setRawMode?.(false);
    } catch {
      // The stream may already be closed.
    }
    stdin.pause();
    let out = ansi.reset;
    if (useMouse) out += ansi.disableMouse;
    out += ansi.disableBracketedPaste + ansi.enableAutowrap + ansi.showCursor;
    if (altScreen) out += ansi.exitAltScreen;
    write(out);
    if (unpatchConsole) {
      // Replay what the app logged, now that the normal screen is back.
      for (const entry of unpatchConsole()) {
        if (entry.stream === 'stderr') stderr.write(entry.text);
        else write(entry.text);
      }
    }
  };

  const crash = (error: unknown): void => {
    restore();
    stderr.write(`${describeError(error)}\n`);
    proc.exit(1);
  };

  function exit(error?: unknown): void {
    if (exiting) return;
    exiting = true;
    restore();
    if (error !== undefined && error === renderer.error) {
      // A render error crashed the tree: report it once the screen is restored.
      stderr.write(`${describeError(error)}\n`);
    }
    queueMicrotask(() => {
      try {
        renderer.unmount();
      } catch {
        // Unmount errors must not mask the exit.
      }
      if (error === undefined) resolveExit();
      else rejectExit(error);
    });
  }

  // Start the terminal session.
  let start = '';
  if (altScreen) start += ansi.enterAltScreen;
  start += ansi.hideCursor + ansi.disableAutowrap + ansi.enableBracketedPaste;
  if (useMouse) start += ansi.enableMouse;
  write(start);
  if (stdin.isTTY === true) stdin.setRawMode?.(true);
  stdin.on('data', onData);
  stdin.resume();
  stdout.on('resize', onResize);

  if (handleProcess) {
    const add = (event: string, handler: (...args: unknown[]) => void): void => {
      processHandlers.push([event, handler]);
      proc.on(event, handler);
    };
    add('exit', () => {
      restore();
    });
    for (const [signal, num] of SIGNALS) {
      add(signal, () => {
        restore();
        proc.exit(128 + num);
      });
    }
    add('uncaughtException', crash);
    add('unhandledRejection', crash);
  }

  renderer.render(element);

  return {
    rerender: (next) => {
      if (!exiting) renderer.render(next);
    },
    unmount: () => {
      exit();
    },
    waitUntilExit: () => exitPromise,
  };
}

import type { ReactNode } from 'react';
import { ConcurrentRoot } from 'react-reconciler/constants.js';
import { AppContext, type AppInternals, type TerminalSize } from '../hooks/context.js';
import { Box } from '../primitives/Box.js';
import { ThemeProvider } from '../theme/ThemeProvider.js';
import { resolveColor, type Theme } from '../theme/theme.js';
import { CellBuffer, contains as rectContains } from './buffer.js';
import { createRealClock, type Clock } from './clock.js';
import { pack, type ColorDepth } from './color.js';
import { createRoot, ElementNode } from './dom.js';
import { KeyEvent, MouseEvent, WheelEvent, type LayoutRect, type MouseEventInit, type YEvent } from './events.js';
import { FocusManager } from './focus.js';
import type { KeyInfo, MouseInfo, ParsedInput } from './input.js';
import { layoutRoot, paintRoot, type HitEntry } from './paint.js';
import { getReconciler } from './reconciler.js';

export interface RendererOptions {
  columns: number;
  rows: number;
  theme: Theme;
  /** Paint the theme background and default text colour on the root. */
  fillBackground: boolean;
  /** Exit on Ctrl+C. */
  exitOnCtrlC: boolean;
  colorDepth: ColorDepth;
  /** 'auto' schedules frames (throttled to `fps`); 'manual' only marks dirty. */
  schedule: 'auto' | 'manual';
  fps: number;
  /** Called with each new frame. */
  onFrame: (buffer: CellBuffer) => void;
  /** Called when the app asks to exit (useApp().exit, Ctrl+C) or crashes. */
  onExit: (error?: unknown) => void;
  /** Clock for timers and animations. Default: real time. */
  clock?: Clock | undefined;
  /** Animations jump to their end state. Default false. */
  reducedMotion?: boolean | undefined;
}

type Handler = ((e: never) => void) | undefined;

/** Ancestors from `node` up to (excluding) its root. */
function chain(node: ElementNode | null): ElementNode[] {
  const out: ElementNode[] = [];
  let n = node;
  while (n && n.type !== 'ytui-root') {
    out.push(n);
    n = n.parent;
  }
  return out;
}

function commonAncestor(a: ElementNode, b: ElementNode): ElementNode | null {
  const set = new Set(chain(a));
  for (const n of chain(b)) if (set.has(n)) return n;
  return null;
}

/**
 * The renderer core: owns the React container, the two roots (app + overlay
 * layer), layout, painting, hit-testing, focus and event dispatch. Terminal
 * I/O lives elsewhere (`terminal.ts`) so this can run headless.
 */
export class Renderer {
  readonly root: ElementNode;
  readonly overlay: ElementNode;
  readonly focus: FocusManager;
  readonly clock: Clock;
  private readonly options: RendererOptions;
  private readonly container: unknown;
  columns: number;
  rows: number;
  buffer: CellBuffer | null = null;
  hits: HitEntry[] = [];
  dirty = true;
  /** First uncaught render error, if any. */
  error: unknown = undefined;
  /** Input listeners in registration order, with their activation stamp. */
  private readonly inputListeners = new Map<(e: KeyEvent) => void, { seq: number; global: boolean }>();
  private readonly sizeListeners = new Set<() => void>();
  private hovered: ElementNode[] = [];
  private pressed: ElementNode | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lastFrameAt = 0;
  private unmounted = false;
  private readonly internals: AppInternals;

  constructor(options: RendererOptions) {
    this.options = options;
    this.clock = options.clock ?? createRealClock();
    this.columns = options.columns;
    this.rows = options.rows;
    const owner = {
      onCommit: () => {
        this.invalidate();
      },
      onAttach: (n: ElementNode) => {
        this.focus.attached(n);
      },
      onDetach: (n: ElementNode, parent: ElementNode) => {
        this.detached(n, parent);
      },
      onUpdate: (n: ElementNode) => {
        this.focus.updated(n);
      },
    };
    this.root = createRoot(owner);
    this.overlay = createRoot(owner);
    this.focus = new FocusManager(() => [this.root, this.overlay]);
    const delegate = {
      focus: (n: ElementNode) => this.focus.focus(n),
      blur: (n: ElementNode) => {
        this.focus.blur(n);
      },
    };
    this.root.focusDelegate = delegate;
    this.overlay.focusDelegate = delegate;
    this.internals = {
      exit: (error?: unknown) => {
        this.options.onExit(error);
      },
      focus: this.focus,
      overlay: this.overlay,
      addInputListener: (l, opts) => {
        this.inputListeners.delete(l);
        this.inputListeners.set(l, { seq: this.focus.stamp(), global: opts?.global === true });
        return () => {
          this.inputListeners.delete(l);
        };
      },
      getSize: (): TerminalSize => ({ columns: this.columns, rows: this.rows }),
      subscribeSize: (l) => {
        this.sizeListeners.add(l);
        return () => {
          this.sizeListeners.delete(l);
        };
      },
      clock: this.clock,
      reducedMotion: options.reducedMotion ?? false,
    };
    const onError = (error: unknown): void => {
      this.error ??= error;
      this.options.onExit(error);
    };
    this.container = getReconciler().createContainer(
      this.root,
      ConcurrentRoot,
      null,
      false,
      null,
      'y-tui',
      onError,
      () => undefined,
      () => undefined,
      () => undefined,
      null,
    );
  }

  get theme(): Theme {
    return this.options.theme;
  }

  private wrap(element: ReactNode): ReactNode {
    const theme = this.options.theme;
    const fill = this.options.fillBackground;
    return (
      <AppContext.Provider value={this.internals}>
        <ThemeProvider theme={theme}>
          <Box flexDirection="column" width="100%" height="100%" {...(fill ? { bg: 'bg', color: 'text' } : {})}>
            {element}
          </Box>
        </ThemeProvider>
      </AppContext.Provider>
    );
  }

  /** Render (or re-render) a React element. Synchronous when `sync` is true. */
  render(element: ReactNode, sync = false): void {
    const r = getReconciler();
    if (sync) {
      r.updateContainerSync(this.wrap(element), this.container, null, null);
      r.flushSyncWork();
    } else {
      r.updateContainer(this.wrap(element), this.container, null, null);
    }
  }

  unmount(sync = true): void {
    if (this.unmounted) return;
    this.unmounted = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const r = getReconciler();
    if (sync) {
      r.updateContainerSync(null, this.container, null, null);
      r.flushSyncWork();
      this.dispose();
    } else {
      r.updateContainer(null, this.container, null, () => {
        this.dispose();
      });
    }
  }

  /** Free the root yoga nodes once the tree is gone. */
  private dispose(): void {
    this.clock.dispose();
    this.root.dispose();
    this.overlay.dispose();
  }

  get isUnmounted(): boolean {
    return this.unmounted;
  }

  /** Mark the frame dirty and (in auto mode) schedule a throttled render. */
  invalidate(): void {
    this.dirty = true;
    if (this.options.schedule !== 'auto' || this.unmounted || this.timer) return;
    const interval = 1000 / Math.max(1, this.options.fps);
    const wait = Math.max(0, this.lastFrameAt + interval - Date.now());
    this.timer = setTimeout(() => {
      this.timer = null;
      this.frame();
    }, wait);
  }

  /** Lay out and paint now. Returns the new buffer. */
  frame(): CellBuffer {
    this.dirty = false;
    this.lastFrameAt = Date.now();
    const buffer = new CellBuffer(this.columns, this.rows);
    const theme = this.options.theme;
    buffer.baseBg = pack(resolveColor('bg', theme));
    buffer.baseFg = pack(resolveColor('text', theme));
    const hits: HitEntry[] = [];
    layoutRoot(this.root, this.columns, this.rows);
    layoutRoot(this.overlay, this.columns, this.rows);
    paintRoot(buffer, this.root, hits);
    paintRoot(buffer, this.overlay, hits);
    this.buffer = buffer;
    this.hits = hits;
    if (!this.unmounted) this.options.onFrame(buffer);
    this.reportLayout();
    return buffer;
  }

  private reportLayout(): void {
    const visit = (n: ElementNode): void => {
      const cb = n.type === 'ytui-box' ? n.boxProps.onLayout : undefined;
      if (cb) {
        const r = n.rect;
        const prev = n.reportedLayout;
        if (prev?.x !== r.x || prev.y !== r.y || prev.width !== r.width || prev.height !== r.height) {
          n.reportedLayout = { ...r };
          cb({ ...r } satisfies LayoutRect);
        }
      }
      for (const c of n.children) if (c instanceof ElementNode) visit(c);
    };
    visit(this.root);
    visit(this.overlay);
  }

  resize(columns: number, rows: number): void {
    if (columns === this.columns && rows === this.rows) return;
    this.columns = columns;
    this.rows = rows;
    for (const l of [...this.sizeListeners]) l();
    this.invalidate();
  }

  /** Topmost element under a cell (respecting zIndex, overlays and pointerEvents). */
  hitTest(x: number, y: number): ElementNode | null {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (h === undefined) continue;
      if (h.node.root() !== null && rectContains(h.rect, x, y)) return h.node;
    }
    return null;
  }

  private detached(node: ElementNode, parent: ElementNode): void {
    this.focus.detached(node, parent);
    this.hovered = this.hovered.filter((n) => n !== node && !chain(n).includes(node));
    if (this.pressed && chain(this.pressed).includes(node)) this.pressed = null;
  }

  /** Run handlers along the bubble path. */
  private bubble(event: YEvent, from: ElementNode | null, prop: string, skipDisabled = false): void {
    for (const n of chain(from)) {
      if (event.isPropagationStopped()) return;
      if (skipDisabled && n.boxProps.disabled === true) continue;
      const h = n.props[prop] as Handler;
      if (typeof h === 'function') {
        event.currentTarget = n;
        (h as (e: YEvent) => void)(event);
      }
    }
  }

  /** Dispatch one parsed input event. */
  dispatch(input: ParsedInput): void {
    if (this.unmounted) return;
    if (input.kind === 'key') this.dispatchKey(input.key);
    else if (input.kind === 'paste') this.dispatchPaste(input.text);
    else this.dispatchMouse(input.mouse);
  }

  private dispatchKey(info: KeyInfo): void {
    if (this.options.exitOnCtrlC && info.ctrl && info.key === 'c' && !info.meta) {
      this.options.onExit();
      return;
    }
    const target = this.focus.focused;
    const event = new KeyEvent('keydown', target, info);
    this.bubble(event, target, 'onKeyDown');
    if (!event.propagationStopped) this.runInputListeners(event);
    if (event.defaultPrevented) return;
    if (info.key === 'tab' && !info.ctrl && !info.meta) {
      if (info.shift) this.focus.focusPrevious();
      else this.focus.focusNext();
      return;
    }
    if (
      (info.key === 'enter' || info.key === 'space') &&
      !info.ctrl &&
      !info.meta &&
      target &&
      target.boxProps.disabled !== true &&
      typeof target.boxProps.onClick === 'function'
    ) {
      const r = target.rect;
      const click = new MouseEvent('click', target, { x: r.x, y: r.y, button: 'left', ctrl: false, meta: false, shift: info.shift, source: 'keyboard' });
      this.bubble(click, target, 'onClick', true);
    }
  }

  private dispatchPaste(text: string): void {
    const target = this.focus.focused;
    const event = new KeyEvent('paste', target, { key: 'paste', text, ctrl: false, meta: false, shift: false, sequence: text });
    this.bubble(event, target, 'onPaste');
    if (event.propagationStopped) return;
    this.runInputListeners(event);
  }

  /**
   * Run `useInput` listeners newest first. While a focus trap is active,
   * listeners registered before it (the app behind a modal) are skipped
   * unless they are `global`.
   */
  private runInputListeners(event: KeyEvent): void {
    const trapSeq = this.focus.activeTrapSeq;
    for (const [l, meta] of [...this.inputListeners].reverse()) {
      if (event.isPropagationStopped()) break;
      if (!this.inputListeners.has(l)) continue;
      if (trapSeq !== null && !meta.global && meta.seq < trapSeq) continue;
      event.currentTarget = null;
      l(event);
    }
  }

  private updateHover(target: ElementNode | null, init: MouseEventInit): void {
    const next = chain(target);
    const prev = this.hovered;
    if (next.length === prev.length && next.every((n, i) => n === prev[i])) return;
    this.hovered = next;
    for (const n of prev) {
      if (!next.includes(n) && n.root() !== null) {
        n.boxProps.onMouseLeave?.(new MouseEvent('mouseleave', n, init));
      }
    }
    for (const n of [...next].reverse()) {
      if (!prev.includes(n)) n.boxProps.onMouseEnter?.(new MouseEvent('mouseenter', n, init));
    }
  }

  private dispatchMouse(m: MouseInfo): void {
    const target = this.hitTest(m.x, m.y);
    const init: MouseEventInit = { x: m.x, y: m.y, button: m.button, ctrl: m.ctrl, meta: m.meta, shift: m.shift };
    switch (m.action) {
      case 'move': {
        this.updateHover(target, init);
        this.bubble(new MouseEvent('mousemove', target, init), target, 'onMouseMove');
        return;
      }
      case 'wheel': {
        this.updateHover(target, init);
        this.bubble(new WheelEvent(target, { ...init, deltaX: m.deltaX, deltaY: m.deltaY }), target, 'onWheel');
        return;
      }
      case 'down': {
        this.updateHover(target, init);
        const event = new MouseEvent('mousedown', target, init);
        this.bubble(event, target, 'onMouseDown');
        this.pressed = target;
        if (!event.defaultPrevented && m.button === 'left') {
          const focusable = chain(target).find((n) => n.boxProps.disabled !== true && (n.boxProps.focusable === true || n.boxProps.tabIndex !== undefined));
          if (focusable) this.focus.focus(focusable);
        }
        return;
      }
      case 'up': {
        this.bubble(new MouseEvent('mouseup', target, init), target, 'onMouseUp');
        const pressed = this.pressed;
        this.pressed = null;
        if (pressed && target && (m.button === 'left' || m.button === 'none')) {
          const at = commonAncestor(pressed, target);
          if (at) this.bubble(new MouseEvent('click', at, { ...init, button: 'left' }), at, 'onClick', true);
        }
        return;
      }
    }
  }
}

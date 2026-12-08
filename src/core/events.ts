import type { YElement } from './dom.js';
import type { KeyInfo, MouseButton } from './input.js';

/** Base class of every Y-TUI event. Mirrors the DOM Event API where it makes sense. */
export class YEvent {
  readonly type: string;
  /** The element the event was dispatched to (null for app-level key events with nothing focused). */
  readonly target: YElement | null;
  /** The element whose handler is currently running. */
  currentTarget: YElement | null;
  private stopped = false;
  private prevented = false;

  constructor(type: string, target: YElement | null) {
    this.type = type;
    this.target = target;
    this.currentTarget = target;
  }

  /** Stop the event from bubbling to ancestors (and from reaching `useInput` handlers for keys). */
  stopPropagation(): void {
    this.stopped = true;
  }

  /** Cancel the default action (focus cycling on Tab, click on Enter/Space, focus on mousedown, …). */
  preventDefault(): void {
    this.prevented = true;
  }

  get propagationStopped(): boolean {
    return this.stopped;
  }

  /** Method form of `propagationStopped` (not subject to control-flow narrowing). */
  isPropagationStopped(): boolean {
    return this.stopped;
  }

  get defaultPrevented(): boolean {
    return this.prevented;
  }
}

/** `keydown` (and `paste`, where `text` is the pasted string and `key` is `'paste'`). */
export class KeyEvent extends YEvent implements KeyInfo {
  readonly key: string;
  readonly text: string;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly shift: boolean;
  readonly sequence: string;

  constructor(type: 'keydown' | 'paste', target: YElement | null, info: KeyInfo) {
    super(type, target);
    this.key = info.key;
    this.text = info.text;
    this.ctrl = info.ctrl;
    this.meta = info.meta;
    this.shift = info.shift;
    this.sequence = info.sequence;
  }

  /** True when this is a plain printable character (no ctrl/meta). */
  get printable(): boolean {
    return this.text.length > 0;
  }
}

export interface MouseEventInit {
  x: number;
  y: number;
  button: MouseButton;
  ctrl: boolean;
  meta: boolean;
  shift: boolean;
  /** 'mouse' for pointer input, 'keyboard' for clicks synthesised from Enter/Space. */
  source?: 'mouse' | 'keyboard';
}

export type MouseEventType = 'mousedown' | 'mouseup' | 'click' | 'mousemove' | 'mouseenter' | 'mouseleave' | 'wheel';

/** Pointer events. Coordinates are 0-based terminal cells. */
export class MouseEvent extends YEvent {
  /** Screen column. */
  readonly x: number;
  /** Screen row. */
  readonly y: number;
  readonly button: MouseButton;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly shift: boolean;
  readonly source: 'mouse' | 'keyboard';

  constructor(type: MouseEventType, target: YElement | null, init: MouseEventInit) {
    super(type, target);
    this.x = init.x;
    this.y = init.y;
    this.button = init.button;
    this.ctrl = init.ctrl;
    this.meta = init.meta;
    this.shift = init.shift;
    this.source = init.source ?? 'mouse';
  }

  /** Column relative to the current target's top-left corner. */
  get localX(): number {
    return this.x - (this.currentTarget?.getRect().x ?? 0);
  }

  /** Row relative to the current target's top-left corner. */
  get localY(): number {
    return this.y - (this.currentTarget?.getRect().y ?? 0);
  }
}

/** Mouse wheel. `deltaY` is -1 (up) or 1 (down); `deltaX` for horizontal wheels. */
export class WheelEvent extends MouseEvent {
  readonly deltaX: number;
  readonly deltaY: number;

  constructor(target: YElement | null, init: MouseEventInit & { deltaX: number; deltaY: number }) {
    super('wheel', target, init);
    this.deltaX = init.deltaX;
    this.deltaY = init.deltaY;
  }
}

export type FocusEventType = 'focus' | 'blur' | 'focusin' | 'focusout';

/**
 * Focus changes. `focus` / `blur` fire on the element itself and do not
 * bubble; `focusin` / `focusout` fire right after them and bubble up the host
 * tree (like the DOM), so a container can tell when focus enters or leaves it.
 */
export class FocusEvent extends YEvent {
  /**
   * The other element involved: the one losing focus (for `focus` /
   * `focusin`) or gaining it (for `blur` / `focusout`). `null` when focus
   * comes from or goes to nowhere (or the element was removed).
   */
  readonly relatedTarget: YElement | null;

  constructor(type: FocusEventType, target: YElement, relatedTarget: YElement | null) {
    super(type, target);
    this.relatedTarget = relatedTarget;
  }
}

/** Layout info passed to `onLayout`. */
export interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

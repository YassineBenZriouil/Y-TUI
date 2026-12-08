import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { ElementNode, type YElement } from '../core/dom.js';
import type { KeyEvent, MouseEvent } from '../core/events.js';
import { useAppInternals, type TerminalSize } from './context.js';

export interface UseAppResult {
  /** Unmount the app and restore the terminal. Pass an error to reject `waitUntilExit()`. */
  exit: (error?: unknown) => void;
}

/** Access app-level controls. */
export function useApp(): UseAppResult {
  const app = useAppInternals();
  return useMemo(() => ({ exit: (error?: unknown) => { app.exit(error); } }), [app]);
}

export interface UseInputOptions {
  /** Disable the handler without unmounting. Default true. */
  isActive?: boolean | undefined;
  /**
   * Keep receiving keys while a focus trap (an open `Modal`) is active even
   * though this handler was registered before it. Default false.
   */
  global?: boolean | undefined;
}

/**
 * Listen to every key press (and paste, with `event.type === 'paste'`) after
 * the focused element's `onKeyDown` handlers had their turn. Handlers run
 * newest-first (the most recently mounted/activated one first), so an overlay
 * can intercept keys before the app below it. Call
 * `event.stopPropagation()` to hide the key from later handlers and
 * `event.preventDefault()` to cancel defaults (Tab focus cycling, Enter/Space click).
 *
 * Focus traps scope input: while a `trapFocus` box is mounted (an open
 * `Modal`), handlers registered before the trap was activated do not run, so
 * background shortcuts stay quiet. Handlers mounted or activated together
 * with or after the trap (the modal's own) still run. Pass `{ global: true }`
 * to opt out.
 */
export function useInput(handler: (event: KeyEvent) => void, options: UseInputOptions = {}): void {
  const app = useAppInternals();
  const ref = useRef(handler);
  ref.current = handler;
  const active = options.isActive ?? true;
  const global = options.global ?? false;
  useEffect(() => {
    if (!active) return undefined;
    return app.addInputListener(
      (e) => {
        ref.current(e);
      },
      { global },
    );
  }, [app, active, global]);
}

/** Current terminal size; re-renders on resize. */
export function useTerminalSize(): TerminalSize {
  const app = useAppInternals();
  const subscribe = useCallback((cb: () => void) => app.subscribeSize(cb), [app]);
  const columns = useSyncExternalStore(subscribe, () => app.getSize().columns);
  const rows = useSyncExternalStore(subscribe, () => app.getSize().rows);
  return useMemo(() => ({ columns, rows }), [columns, rows]);
}

export interface FocusManagerApi {
  /** The focused element, or null. */
  focused: YElement | null;
  focusNext: () => void;
  focusPrevious: () => void;
  /** Focus an element by `id` prop or by reference. Returns false if it cannot take focus. */
  focus: (target: string | YElement) => boolean;
  /** Clear focus. */
  blur: () => void;
}

/** Programmatic focus control; re-renders when focus moves. */
export function useFocusManager(): FocusManagerApi {
  const app = useAppInternals();
  const fm = app.focus;
  const subscribe = useCallback((cb: () => void) => fm.subscribe(cb), [fm]);
  const focused = useSyncExternalStore(subscribe, () => fm.focused);
  return useMemo(
    () => ({
      focused,
      focusNext: () => { fm.focusNext(); },
      focusPrevious: () => { fm.focusPrevious(); },
      focus: (target: string | YElement) => (typeof target === 'string' ? fm.focusId(target) : target instanceof ElementNode && fm.focus(target)),
      blur: () => { fm.blur(); },
    }),
    [fm, focused],
  );
}

export interface UseFocusOptions {
  /** Focus on mount. */
  autoFocus?: boolean | undefined;
  /** Exclude from focus. */
  disabled?: boolean | undefined;
  /** Tab order (see `Box.tabIndex`). */
  tabIndex?: number | undefined;
  /** `id` for `useFocusManager().focus(id)`. */
  id?: string | undefined;
}

export interface FocusProps {
  ref: RefObject<YElement | null>;
  focusable: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  tabIndex?: number;
  id?: string;
}

export interface UseFocusResult {
  /** True while the element holds keyboard focus. */
  isFocused: boolean;
  /** Spread onto the `<Box>` that should take focus. */
  focusProps: FocusProps;
  /** The same ref as `focusProps.ref`. */
  ref: RefObject<YElement | null>;
  focus: () => void;
  blur: () => void;
}

/**
 * Make a Box focusable and track its focus state.
 *
 * ```tsx
 * const { isFocused, focusProps } = useFocus();
 * return <Box {...focusProps} borderStyle="rounded" borderColor={isFocused ? 'focusRing' : 'borderInput'} />;
 * ```
 */
export function useFocus(options: UseFocusOptions = {}): UseFocusResult {
  const app = useAppInternals();
  const fm = app.focus;
  const ref = useRef<YElement | null>(null);
  const subscribe = useCallback((cb: () => void) => fm.subscribe(cb), [fm]);
  const isFocused = useSyncExternalStore(subscribe, () => ref.current !== null && fm.focused === ref.current);
  const focusProps = useMemo(() => {
    const p: FocusProps = { ref, focusable: true };
    if (options.autoFocus !== undefined) p.autoFocus = options.autoFocus;
    if (options.disabled !== undefined) p.disabled = options.disabled;
    if (options.tabIndex !== undefined) p.tabIndex = options.tabIndex;
    if (options.id !== undefined) p.id = options.id;
    return p;
  }, [options.autoFocus, options.disabled, options.tabIndex, options.id]);
  return {
    isFocused,
    focusProps,
    ref,
    focus: () => {
      ref.current?.focus();
    },
    blur: () => {
      ref.current?.blur();
    },
  };
}

export interface HoverProps {
  onMouseEnter: (event: MouseEvent) => void;
  onMouseLeave: (event: MouseEvent) => void;
}

/**
 * Track mouse hover over a Box.
 *
 * ```tsx
 * const [hovered, hoverProps] = useHover();
 * return <Box {...hoverProps} bg={hovered ? 'hover' : undefined} />;
 * ```
 */
export function useHover(): [hovered: boolean, hoverProps: HoverProps] {
  const [hovered, setHovered] = useState(false);
  const props = useMemo<HoverProps>(
    () => ({
      onMouseEnter: () => { setHovered(true); },
      onMouseLeave: () => { setHovered(false); },
    }),
    [],
  );
  return [hovered, props];
}

/** Absolute position and size of an element from the last rendered frame. */
export function measureElement(node: YElement | null): { x: number; y: number; width: number; height: number } {
  return node ? node.getRect() : { x: 0, y: 0, width: 0, height: 0 };
}

import { createContext, useContext } from 'react';
import type { Clock } from '../core/clock.js';
import type { ElementNode } from '../core/dom.js';
import type { KeyEvent } from '../core/events.js';
import type { FocusManager } from '../core/focus.js';

export interface TerminalSize {
  columns: number;
  rows: number;
}

/** What a mounted Y-TUI app exposes to hooks. @internal */
export interface AppInternals {
  exit(error?: unknown): void;
  readonly focus: FocusManager;
  readonly overlay: ElementNode;
  addInputListener(listener: (event: KeyEvent) => void, options?: { global?: boolean | undefined }): () => void;
  getSize(): TerminalSize;
  subscribeSize(listener: () => void): () => void;
  /** The renderer-owned clock every timer and animation runs on. */
  readonly clock: Clock;
  /** Whether animations should jump to their end state. */
  readonly reducedMotion: boolean;
}

export const AppContext = createContext<AppInternals | null>(null);

/** @internal */
export function useAppInternals(): AppInternals {
  const app = useContext(AppContext);
  if (app === null) throw new Error('Y-TUI: hooks must be used inside a tree mounted with render() or renderTest().');
  return app;
}

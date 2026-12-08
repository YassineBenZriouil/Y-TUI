import { ElementNode } from './dom.js';
import { FocusEvent } from './events.js';

function isFocusable(node: ElementNode): boolean {
  if (node.type !== 'ytui-box') return false;
  const p = node.boxProps;
  if (p.disabled === true) return false;
  return p.focusable === true || p.tabIndex !== undefined;
}

function isHidden(node: ElementNode): boolean {
  return node.type === 'ytui-box' && node.boxProps.display === 'none';
}

export function contains(ancestor: ElementNode, node: ElementNode | null): boolean {
  let n = node;
  while (n) {
    if (n === ancestor) return true;
    n = n.parent;
  }
  return false;
}

/**
 * Tracks keyboard focus across the main tree and the overlay layer, with
 * Tab-order traversal and focus traps (boxes with `trapFocus`).
 */
export class FocusManager {
  focused: ElementNode | null = null;
  private readonly roots: () => ElementNode[];
  private readonly traps: { node: ElementNode; restore: ElementNode | null }[] = [];
  private readonly listeners = new Set<() => void>();

  constructor(roots: () => ElementNode[]) {
    this.roots = roots;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** The innermost active trap, if any. */
  get activeTrap(): ElementNode | null {
    return this.traps[this.traps.length - 1]?.node ?? null;
  }

  /** Focusable elements in Tab order, restricted to the active trap. */
  order(): ElementNode[] {
    const scope = this.activeTrap;
    const found: ElementNode[] = [];
    const walk = (n: ElementNode): void => {
      if (isHidden(n)) return;
      if (isFocusable(n) && (n.boxProps.tabIndex ?? 0) >= 0) found.push(n);
      for (const c of n.children) if (c instanceof ElementNode) walk(c);
    };
    if (scope) walk(scope);
    else for (const r of this.roots()) walk(r);
    const positive = found.filter((n) => (n.boxProps.tabIndex ?? 0) > 0).sort((a, b) => (a.boxProps.tabIndex ?? 0) - (b.boxProps.tabIndex ?? 0));
    const rest = found.filter((n) => (n.boxProps.tabIndex ?? 0) <= 0);
    return [...positive, ...rest];
  }

  private emit(): void {
    for (const l of [...this.listeners]) l();
  }

  /** Focus an element. Returns false when it is not focusable or outside the active trap. */
  focus(node: ElementNode | null): boolean {
    if (node === this.focused) return true;
    if (node !== null) {
      if (!isFocusable(node) || node.root() === null) return false;
      const trap = this.activeTrap;
      if (trap && !contains(trap, node)) return false;
    }
    const prev = this.focused;
    this.focused = node;
    if (prev) prev.boxProps.onBlur?.(new FocusEvent('blur', prev, node));
    if (node) node.boxProps.onFocus?.(new FocusEvent('focus', node, prev));
    this.emit();
    return true;
  }

  blur(node?: ElementNode): void {
    if (node === undefined || node === this.focused) this.focus(null);
  }

  /** Focus the element with this `id`. */
  focusId(id: string): boolean {
    const find = (n: ElementNode): ElementNode | null => {
      if (n.id === id) return n;
      for (const c of n.children) {
        if (c instanceof ElementNode) {
          const r = find(c);
          if (r) return r;
        }
      }
      return null;
    };
    for (const r of this.roots()) {
      const hit = find(r);
      if (hit) return this.focus(hit);
    }
    return false;
  }

  private step(delta: 1 | -1): void {
    const order = this.order();
    if (order.length === 0) return;
    const i = this.focused ? order.indexOf(this.focused) : -1;
    const next = i === -1 ? (delta === 1 ? order[0] : order[order.length - 1]) : order[(i + delta + order.length) % order.length];
    if (next) this.focus(next);
  }

  focusNext(): void {
    this.step(1);
  }

  focusPrevious(): void {
    this.step(-1);
  }

  /** Called when an element (and its subtree) is attached to a root. */
  attached(node: ElementNode): void {
    const traps: ElementNode[] = [];
    const walk = (n: ElementNode): void => {
      if (n.type === 'ytui-box' && n.boxProps.trapFocus === true) traps.push(n);
      for (const c of n.children) if (c instanceof ElementNode) walk(c);
    };
    walk(node);
    for (const t of traps) {
      this.traps.push({ node: t, restore: this.focused });
      if (!contains(t, this.focused)) this.focus(this.order()[0] ?? null);
    }
  }

  /** Called when an element (and its subtree) is detached. */
  detached(node: ElementNode): void {
    let restore: ElementNode | null | undefined;
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const t = this.traps[i];
      if (t && contains(node, t.node)) {
        restore = t.restore;
        this.traps.splice(i, 1);
      }
    }
    if (contains(node, this.focused)) {
      this.focused = null;
      this.emit();
    }
    if (restore?.root() != null && !contains(node, restore)) {
      this.focus(restore);
    }
  }

  /** Re-check traps whose `trapFocus` prop changed. */
  updated(node: ElementNode): void {
    const isTrap = node.boxProps.trapFocus === true;
    const index = this.traps.findIndex((t) => t.node === node);
    if (isTrap && index === -1) this.attached(node);
    else if (!isTrap && index !== -1) {
      const entry = this.traps[index];
      this.traps.splice(index, 1);
      if (entry?.restore && entry.restore.root() !== null) this.focus(entry.restore);
    }
    if (this.focused === node && !isFocusable(node)) this.focus(null);
  }
}

import { MeasureMode, type Node as YogaNode } from 'yoga-layout';
import type { BorderStyle } from './borders.js';
import type { RGBA } from './color.js';
import type { FocusEvent, KeyEvent, LayoutRect, MouseEvent, WheelEvent } from './events.js';
import { applyLayout, createYogaNode, freeYogaNode, LAYOUT_KEYS, type LayoutProps } from './styles.js';
import { layoutLines, naturalWidth, toGlyphLines, type Line, type TextWrap } from './text-layout.js';

/** Resolved inline text style (colours already parsed). */
export interface SpanStyle {
  fg?: RGBA | undefined;
  bg?: RGBA | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  dim?: boolean | undefined;
  strikethrough?: boolean | undefined;
  inverse?: boolean | undefined;
  /** OSC 8 hyperlink target. */
  href?: string | undefined;
}

export interface BorderColors {
  top?: RGBA | undefined;
  right?: RGBA | undefined;
  bottom?: RGBA | undefined;
  left?: RGBA | undefined;
}

/** Event handler props shared by Box. */
export interface BoxEventProps {
  onClick?: ((event: MouseEvent) => void) | undefined;
  onMouseDown?: ((event: MouseEvent) => void) | undefined;
  onMouseUp?: ((event: MouseEvent) => void) | undefined;
  onMouseMove?: ((event: MouseEvent) => void) | undefined;
  onMouseEnter?: ((event: MouseEvent) => void) | undefined;
  onMouseLeave?: ((event: MouseEvent) => void) | undefined;
  onWheel?: ((event: WheelEvent) => void) | undefined;
  onKeyDown?: ((event: KeyEvent) => void) | undefined;
  onPaste?: ((event: KeyEvent) => void) | undefined;
  onFocus?: ((event: FocusEvent) => void) | undefined;
  onBlur?: ((event: FocusEvent) => void) | undefined;
  /** Focus moved to this element or a descendant (bubbles; `relatedTarget` lost focus). */
  onFocusIn?: ((event: FocusEvent) => void) | undefined;
  /** Focus left this element or a descendant (bubbles; `relatedTarget` gains focus). */
  onFocusOut?: ((event: FocusEvent) => void) | undefined;
  onLayout?: ((rect: LayoutRect) => void) | undefined;
}

/** Props of the `ytui-box` host element (colours resolved). */
export interface BoxHostProps extends LayoutProps, BoxEventProps {
  bg?: RGBA | undefined;
  backgroundClip?: 'border-box' | 'padding-box' | undefined;
  color?: RGBA | undefined;
  borderStyle?: BorderStyle | undefined;
  borderColors?: BorderColors | undefined;
  borderTop?: boolean | undefined;
  borderRight?: boolean | undefined;
  borderBottom?: boolean | undefined;
  borderLeft?: boolean | undefined;
  zIndex?: number | undefined;
  pointerEvents?: 'auto' | 'none' | undefined;
  scrollTop?: number | undefined;
  scrollLeft?: number | undefined;
  focusable?: boolean | undefined;
  tabIndex?: number | undefined;
  autoFocus?: boolean | undefined;
  trapFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  id?: string | undefined;
}

/** Props of the `ytui-text` host element. */
export interface TextHostProps {
  style: SpanStyle;
  wrap: TextWrap;
  align: 'left' | 'center' | 'right';
  gradient?: readonly RGBA[] | undefined;
}

/** Props of the `ytui-span` host element (a `<Text>` nested in a `<Text>`). */
export interface SpanHostProps {
  style: SpanStyle;
}

export type ElementType = 'ytui-root' | 'ytui-box' | 'ytui-text' | 'ytui-span';

/** Callbacks the renderer core installs on a root element. */
export interface RootOwner {
  onCommit(): void;
  onAttach(node: ElementNode): void;
  /** `parent` is the element the node was removed from (already unlinked). */
  onDetach(node: ElementNode, parent: ElementNode): void;
  onUpdate(node: ElementNode): void;
}

export class TextNode {
  readonly type = '#text';
  text: string;
  parent: ElementNode | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

export type ChildNode = ElementNode | TextNode;

export interface StyledSegment {
  text: string;
  style: SpanStyle;
}

const EMPTY_RECT: LayoutRect = { x: 0, y: 0, width: 0, height: 0 };

/** The public face of a host element: what `ref`, event targets and `focused` expose. */
export interface YElement {
  /** The `id` prop, if any. */
  readonly id: string | undefined;
  /** Absolute position and size from the last rendered frame. */
  getRect(): LayoutRect;
  /** Move keyboard focus here (the element must be focusable). */
  focus(): void;
  /** Remove keyboard focus from this element if it has it. */
  blur(): void;
  /** True when `other` is this element or one of its descendants in the host tree (like DOM `Node.contains`). */
  contains(other: YElement | null | undefined): boolean;
}

/**
 * A host element: what `ref` on a `<Box>` points at. Read-only for component
 * code apart from `focus()` / `blur()`.
 */
export class ElementNode implements YElement {
  readonly type: ElementType;
  props: Record<string, unknown>;
  readonly yoga: YogaNode | null;
  parent: ElementNode | null = null;
  readonly children: ChildNode[] = [];
  /** Set on root elements only. */
  owner: RootOwner | null = null;
  /** Absolute rect from the last paint (after scroll offsets). */
  rect: LayoutRect = EMPTY_RECT;
  /** Whether the element was painted (inside its clip) in the last frame. */
  painted = false;
  /** Last rect reported to onLayout. */
  reportedLayout: LayoutRect | null = null;
  private textCache: Line<SpanStyle>[] | null = null;
  /** @internal focus hooks into the renderer core */
  focusDelegate: { focus(node: ElementNode): void; blur(node: ElementNode): void } | null = null;

  constructor(type: ElementType, props: Record<string, unknown>) {
    this.type = type;
    this.props = props;
    this.yoga = type === 'ytui-span' ? null : createYogaNode();
    if (type === 'ytui-text' && this.yoga) {
      this.yoga.setMeasureFunc((width, widthMode) => this.measureText(width, widthMode));
    }
    this.applyProps();
  }

  /** The `id` prop, if any. */
  get id(): string | undefined {
    const id = this.props.id;
    return typeof id === 'string' ? id : undefined;
  }

  /** Absolute position and size from the last rendered frame. */
  getRect(): LayoutRect {
    return { ...this.rect };
  }

  /** Move keyboard focus here (the element must be focusable). */
  focus(): void {
    this.root()?.focusDelegate?.focus(this);
  }

  /** Remove keyboard focus from this element if it has it. */
  blur(): void {
    this.root()?.focusDelegate?.blur(this);
  }

  /** True when `other` is this element or one of its descendants in the host tree (like DOM `Node.contains`). */
  contains(other: YElement | null | undefined): boolean {
    let n: ElementNode | null = other instanceof ElementNode ? other : null;
    while (n) {
      if (n === this) return true;
      n = n.parent;
    }
    return false;
  }

  /** Root element this node is attached to (null when detached). */
  root(): ElementNode | null {
    if (this.parent) return this.parent.root();
    return this.type === 'ytui-root' ? this : null;
  }

  get boxProps(): BoxHostProps {
    return this.props;
  }

  borderWidths(): { top: number; right: number; bottom: number; left: number } {
    const p = this.boxProps;
    if (this.type !== 'ytui-box' || p.borderStyle === undefined || p.borderStyle === 'none') {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    return {
      top: p.borderTop === false ? 0 : 1,
      right: p.borderRight === false ? 0 : 1,
      bottom: p.borderBottom === false ? 0 : 1,
      left: p.borderLeft === false ? 0 : 1,
    };
  }

  /** Push props into yoga. */
  applyProps(): void {
    if (!this.yoga) return;
    // Emulate CSS `min-height: auto`: in a column, items do not shrink below
    // their content (they overflow instead) unless they clip (`overflow:
    // hidden`) or set flexShrink. In a row they shrink, and text wraps.
    const shrink = this.inColumn() ? 0 : 1;
    if (this.type === 'ytui-box') {
      const p = this.props as LayoutProps;
      applyLayout(this.yoga, p, this.borderWidths(), p.overflow === 'hidden' ? 1 : shrink);
    } else if (this.type === 'ytui-text') {
      applyLayout(this.yoga, {}, { top: 0, right: 0, bottom: 0, left: 0 }, shrink);
    }
  }

  private inColumn(): boolean {
    const p = this.parent;
    if (p === null) return false;
    if (p.type === 'ytui-root') return true;
    const dir = p.boxProps.flexDirection;
    return dir === 'column' || dir === 'column-reverse';
  }

  /** Update props; returns true when layout-relevant props changed. */
  setProps(next: Record<string, unknown>): void {
    const prev = this.props;
    this.props = next;
    if (this.type === 'ytui-box') {
      const layoutChanged =
        LAYOUT_KEYS.some((k) => prev[k] !== next[k]) ||
        ['borderStyle', 'borderTop', 'borderRight', 'borderBottom', 'borderLeft'].some((k) => prev[k] !== next[k]);
      if (layoutChanged) this.applyProps();
      if (prev.flexDirection !== next.flexDirection) {
        for (const c of this.children) if (c instanceof ElementNode) c.applyProps();
      }
      this.root()?.owner?.onUpdate(this);
    } else if (!sameTextProps(prev, next)) {
      // Text style or wrap mode may change line breaking.
      this.markTextDirty();
    }
  }

  appendChild(child: ChildNode): void {
    this.insertBefore(child, null);
  }

  insertBefore(child: ChildNode, before: ChildNode | null): void {
    const moving = child.parent !== null;
    if (child.parent) child.parent.detach(child);
    let index = before === null ? -1 : this.children.indexOf(before);
    if (index === -1) index = this.children.length;
    this.children.splice(index, 0, child);
    child.parent = this;
    if (child instanceof ElementNode && child.yoga && this.yoga && this.type !== 'ytui-text') {
      // Yoga index counts only children that have yoga nodes.
      let yogaIndex = 0;
      for (let i = 0; i < index; i++) {
        const c = this.children[i];
        if (c instanceof ElementNode && c.yoga) yogaIndex++;
      }
      this.yoga.insertChild(child.yoga, yogaIndex);
    }
    this.markTextDirty();
    if (child instanceof ElementNode && this.type !== 'ytui-text' && this.type !== 'ytui-span') child.applyProps();
    if (child instanceof ElementNode && !moving) this.root()?.owner?.onAttach(child);
  }

  /** Unlink a child without notifying the owner or freeing it (used when moving). */
  private detach(child: ChildNode): void {
    const index = this.children.indexOf(child);
    if (index === -1) return;
    this.children.splice(index, 1);
    if (child instanceof ElementNode && child.yoga && this.yoga && this.type !== 'ytui-text') {
      this.yoga.removeChild(child.yoga);
    }
    child.parent = null;
    this.markTextDirty();
  }

  /** Remove a child for good: the owner is notified and its yoga nodes are freed. */
  removeChild(child: ChildNode): void {
    if (!this.children.includes(child)) return;
    const owner = this.root()?.owner;
    this.detach(child);
    if (child instanceof ElementNode) {
      owner?.onDetach(child, this);
      child.dispose();
    }
  }

  /** Free yoga nodes for this subtree. */
  dispose(): void {
    for (const c of this.children) if (c instanceof ElementNode) c.dispose();
    if (this.yoga) {
      const parentYoga = this.yoga.getParent();
      if (parentYoga) parentYoga.removeChild(this.yoga);
      // Detach yoga children before freeing so free() does not touch them.
      while (this.yoga.getChildCount() > 0) {
        const c = this.yoga.getChild(0);
        this.yoga.removeChild(c);
      }
      freeYogaNode(this.yoga);
      (this as { yoga: YogaNode | null }).yoga = null;
    }
  }

  /** Invalidate cached text layout of the nearest text element. */
  markTextDirty(): void {
    if (this.type === 'ytui-span') {
      this.parent?.markTextDirty();
      return;
    }
    if (this.type === 'ytui-text') {
      this.textCache = null;
      this.yoga?.markDirty();
    }
  }

  /** Styled segments of a text element's content. */
  segments(): StyledSegment[] {
    const out: StyledSegment[] = [];
    const walk = (node: ElementNode, style: SpanStyle): void => {
      for (const c of node.children) {
        if (c instanceof TextNode) out.push({ text: c.text, style });
        else walk(c, mergeStyle(style, (c.props as unknown as SpanHostProps).style));
      }
    };
    walk(this, {});
    return out;
  }

  /** Hard lines (before wrapping) of a text element, cached. */
  glyphLines(): Line<SpanStyle>[] {
    this.textCache ??= toGlyphLines(this.segments());
    return this.textCache;
  }

  get textProps(): TextHostProps {
    return this.props as unknown as TextHostProps;
  }

  /** Lines of a text element laid out to `width`. */
  layoutText(width: number): Line<SpanStyle>[] {
    return layoutLines(this.glyphLines(), width, this.textProps.wrap);
  }

  private measureText(width: number, widthMode: MeasureMode): { width: number; height: number } {
    const lines = this.glyphLines();
    const segs = lines.length === 1 && lines[0]?.length === 0;
    if (segs) return { width: 0, height: 0 };
    const natural = naturalWidth(lines);
    if (widthMode === MeasureMode.Undefined || natural <= width) return { width: natural, height: lines.length };
    const laid = this.layoutText(width);
    return { width: Math.min(width, naturalWidth(laid)), height: laid.length };
  }
}

function sameColor(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const x = a as RGBA;
  const y = b as RGBA;
  return x.r === y.r && x.g === y.g && x.b === y.b && x.a === y.a;
}

function sameStyle(a: SpanStyle | undefined, b: SpanStyle | undefined): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof SpanStyle>;
  for (const k of keys) {
    if (k === 'fg' || k === 'bg' ? !sameColor(a[k], b[k]) : a[k] !== b[k]) return false;
  }
  return true;
}

/** Shallow, value-aware comparison of text/span props (avoids needless re-measuring). */
function sameTextProps(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  if (a.wrap !== b.wrap || a.align !== b.align) return false;
  if (!sameStyle(a.style as SpanStyle | undefined, b.style as SpanStyle | undefined)) return false;
  const ga = a.gradient as readonly RGBA[] | undefined;
  const gb = b.gradient as readonly RGBA[] | undefined;
  if (ga === gb) return true;
  if (ga?.length !== gb?.length || ga === undefined || gb === undefined) return false;
  return ga.every((c, i) => sameColor(c, gb[i]));
}

/** Child style wins over parent style, property by property. */
export function mergeStyle(parent: SpanStyle, child: SpanStyle): SpanStyle {
  const out: SpanStyle = { ...parent };
  for (const [k, v] of Object.entries(child)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

export function createRoot(owner: RootOwner): ElementNode {
  const root = new ElementNode('ytui-root', {});
  root.owner = owner;
  if (root.yoga) applyLayout(root.yoga, { flexDirection: 'column' }, { top: 0, right: 0, bottom: 0, left: 0 });
  return root;
}

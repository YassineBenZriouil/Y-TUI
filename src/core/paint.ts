import { BORDERS } from './borders.js';
import { Attr, CellBuffer, intersect, type CellStyle, type Rect } from './buffer.js';
import { blend, DEFAULT_COLOR, gradientAt, pack, type PackedColor, type RGBA } from './color.js';
import { ElementNode, mergeStyle, type SpanStyle } from './dom.js';
import { lineWidth } from './text-layout.js';

/** A painted element and the visible part of its rect, in paint order. */
export interface HitEntry {
  node: ElementNode;
  rect: Rect;
}

interface Inherited {
  fg: RGBA | undefined;
}

function attrsOf(s: SpanStyle): number {
  return (
    (s.bold === true ? Attr.bold : 0) |
    (s.dim === true ? Attr.dim : 0) |
    (s.italic === true ? Attr.italic : 0) |
    (s.underline === true ? Attr.underline : 0) |
    (s.inverse === true ? Attr.inverse : 0) |
    (s.strikethrough === true ? Attr.strikethrough : 0)
  );
}

/** Pack a colour, blending translucent colours over the cell's current background. */
function solid(buffer: CellBuffer, color: RGBA | undefined, x: number, y: number): PackedColor {
  if (color === undefined) return DEFAULT_COLOR;
  if (color.a >= 1) return pack(color);
  const under = buffer.cell(x, y)?.bg ?? DEFAULT_COLOR;
  return blend(under, color, buffer.baseBg);
}

function resetPainted(node: ElementNode): void {
  node.painted = false;
  for (const c of node.children) if (c instanceof ElementNode) resetPainted(c);
}

/** Children in paint order: stable-sorted by zIndex. */
function paintOrder(node: ElementNode): ElementNode[] {
  const kids = node.children.filter((c): c is ElementNode => c instanceof ElementNode && c.yoga !== null);
  if (!kids.some((k) => (k.boxProps.zIndex ?? 0) !== 0)) return kids;
  return kids
    .map((k, i) => ({ k, i, z: k.boxProps.zIndex ?? 0 }))
    .sort((a, b) => a.z - b.z || a.i - b.i)
    .map((e) => e.k);
}

function paintBorder(buffer: CellBuffer, node: ElementNode, r: Rect, clip: Rect, inherited: Inherited): void {
  const p = node.boxProps;
  if (p.borderStyle === undefined || p.borderStyle === 'none' || r.width <= 0 || r.height <= 0) return;
  const chars = BORDERS[p.borderStyle];
  const b = node.borderWidths();
  const colors = p.borderColors ?? {};
  const style = (c: RGBA | undefined, x: number, y: number): CellStyle => ({
    fg: solid(buffer, c ?? inherited.fg, x, y),
    bg: DEFAULT_COLOR,
    attrs: 0,
  });
  const right = r.x + r.width - 1;
  const bottom = r.y + r.height - 1;
  if (b.top) {
    for (let x = r.x + b.left; x <= right - b.right; x++) buffer.put(x, r.y, chars.top, 1, style(colors.top, x, r.y), clip);
  }
  if (b.bottom && r.height > (b.top ? 1 : 0)) {
    for (let x = r.x + b.left; x <= right - b.right; x++) buffer.put(x, bottom, chars.bottom, 1, style(colors.bottom, x, bottom), clip);
  }
  if (b.left) {
    for (let y = r.y + b.top; y <= bottom - b.bottom; y++) buffer.put(r.x, y, chars.left, 1, style(colors.left, r.x, y), clip);
  }
  if (b.right && r.width > (b.left ? 1 : 0)) {
    for (let y = r.y + b.top; y <= bottom - b.bottom; y++) buffer.put(right, y, chars.right, 1, style(colors.right, right, y), clip);
  }
  if (b.top && b.left) buffer.put(r.x, r.y, chars.topLeft, 1, style(colors.top ?? colors.left, r.x, r.y), clip);
  if (b.top && b.right && r.width > 1) buffer.put(right, r.y, chars.topRight, 1, style(colors.top ?? colors.right, right, r.y), clip);
  if (b.bottom && b.left && r.height > 1) buffer.put(r.x, bottom, chars.bottomLeft, 1, style(colors.bottom ?? colors.left, r.x, bottom), clip);
  if (b.bottom && b.right && r.width > 1 && r.height > 1) {
    buffer.put(right, bottom, chars.bottomRight, 1, style(colors.bottom ?? colors.right, right, bottom), clip);
  }
}

function paintText(buffer: CellBuffer, node: ElementNode, r: Rect, clip: Rect, inherited: Inherited): void {
  const tp = node.textProps;
  const textClip = intersect(clip, r);
  if (textClip.width <= 0 || textClip.height <= 0) return;
  const lines = node.layoutText(r.width);
  const base = mergeStyle({ fg: inherited.fg }, tp.style);
  const gradient = tp.gradient && tp.gradient.length > 0 ? tp.gradient : undefined;
  lines.forEach((line, row) => {
    const y = r.y + row;
    if (y >= textClip.y + textClip.height) return;
    const lw = lineWidth(line);
    let x = r.x;
    if (tp.align === 'center') x += Math.max(0, Math.floor((r.width - lw) / 2));
    else if (tp.align === 'right') x += Math.max(0, r.width - lw);
    for (const gl of line) {
      const s = mergeStyle(base, gl.style);
      let fgColor = s.fg;
      if (gradient && gl.style.fg === undefined) {
        fgColor = gradientAt(gradient, r.width <= 1 ? 0 : (x - r.x) / (r.width - 1));
      }
      const style: CellStyle = { fg: solid(buffer, fgColor, x, y), bg: solid(buffer, s.bg, x, y), attrs: attrsOf(s), link: buffer.linkId(s.href) };
      x += buffer.put(x, y, gl.g, gl.w, style, textClip);
    }
  });
}

function paintNode(
  buffer: CellBuffer,
  node: ElementNode,
  originX: number,
  originY: number,
  clip: Rect,
  inherited: Inherited,
  hits: HitEntry[],
): void {
  const yoga = node.yoga;
  if (!yoga) return;
  if (node.type === 'ytui-box' && node.boxProps.display === 'none') return;
  const r: Rect = {
    x: originX + yoga.getComputedLeft(),
    y: originY + yoga.getComputedTop(),
    width: yoga.getComputedWidth(),
    height: yoga.getComputedHeight(),
  };
  node.rect = r;
  const visible = intersect(r, clip);
  node.painted = visible.width > 0 && visible.height > 0;

  if (node.type === 'ytui-text') {
    paintText(buffer, node, r, clip, inherited);
    return;
  }

  const p = node.boxProps;
  if (node.type === 'ytui-box') {
    if (p.bg) {
      if (p.backgroundClip === 'padding-box') {
        const bw = node.borderWidths();
        buffer.fill({ x: r.x + bw.left, y: r.y + bw.top, width: r.width - bw.left - bw.right, height: r.height - bw.top - bw.bottom }, p.bg, clip);
      } else {
        buffer.fill(r, p.bg, clip);
      }
    }
    paintBorder(buffer, node, r, clip, inherited);
    if (node.painted && p.pointerEvents !== 'none') hits.push({ node, rect: visible });
  }

  const b = node.borderWidths();
  let childClip = clip;
  if (p.overflow === 'hidden') {
    childClip = intersect(clip, {
      x: r.x + b.left,
      y: r.y + b.top,
      width: r.width - b.left - b.right,
      height: r.height - b.top - b.bottom,
    });
  }
  const next: Inherited = { fg: p.color ?? inherited.fg };
  const ox = r.x - (p.scrollLeft ?? 0);
  const oy = r.y - (p.scrollTop ?? 0);
  for (const child of paintOrder(node)) paintNode(buffer, child, ox, oy, childClip, next, hits);
}

/** Lay out a root element to the given size. */
export function layoutRoot(root: ElementNode, width: number, height: number): void {
  const yoga = root.yoga;
  if (!yoga) return;
  yoga.setWidth(width);
  yoga.setHeight(height);
  yoga.calculateLayout(width, height);
}

/** Paint a laid-out root into the buffer, appending hit-test entries in paint order. */
export function paintRoot(buffer: CellBuffer, root: ElementNode, hits: HitEntry[]): void {
  resetPainted(root);
  paintNode(buffer, root, 0, 0, buffer.bounds, { fg: undefined }, hits);
}

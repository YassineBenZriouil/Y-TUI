import Yoga, {
  Align,
  Display,
  Edge,
  FlexDirection,
  Gutter,
  Justify,
  Overflow,
  PositionType,
  Wrap,
  type Node as YogaNode,
} from 'yoga-layout';

/** A length in cells, or a percentage of the parent (`'50%'`). */
export type Dimension = number | `${number}%`;
/** A length that may also be `'auto'`. */
export type DimensionAuto = Dimension | 'auto';

export type FlexDirectionValue = 'row' | 'column' | 'row-reverse' | 'column-reverse';
export type FlexWrapValue = 'nowrap' | 'wrap' | 'wrap-reverse';
export type JustifyContentValue = 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
export type AlignItemsValue = 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
export type AlignSelfValue = AlignItemsValue | 'auto';
export type AlignContentValue = 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'space-between' | 'space-around' | 'space-evenly';

/** Flexbox layout props, named and behaving like CSS. */
export interface LayoutProps {
  display?: 'flex' | 'none' | undefined;
  position?: 'relative' | 'absolute' | undefined;
  top?: Dimension | undefined;
  right?: Dimension | undefined;
  bottom?: Dimension | undefined;
  left?: Dimension | undefined;
  width?: DimensionAuto | undefined;
  height?: DimensionAuto | undefined;
  minWidth?: Dimension | undefined;
  minHeight?: Dimension | undefined;
  maxWidth?: Dimension | undefined;
  maxHeight?: Dimension | undefined;
  aspectRatio?: number | undefined;
  flex?: number | undefined;
  flexDirection?: FlexDirectionValue | undefined;
  flexWrap?: FlexWrapValue | undefined;
  flexGrow?: number | undefined;
  flexShrink?: number | undefined;
  flexBasis?: DimensionAuto | undefined;
  justifyContent?: JustifyContentValue | undefined;
  alignItems?: AlignItemsValue | undefined;
  alignSelf?: AlignSelfValue | undefined;
  alignContent?: AlignContentValue | undefined;
  gap?: number | undefined;
  rowGap?: number | undefined;
  columnGap?: number | undefined;
  padding?: number | undefined;
  paddingX?: number | undefined;
  paddingY?: number | undefined;
  paddingTop?: number | undefined;
  paddingRight?: number | undefined;
  paddingBottom?: number | undefined;
  paddingLeft?: number | undefined;
  margin?: number | 'auto' | undefined;
  marginX?: number | 'auto' | undefined;
  marginY?: number | 'auto' | undefined;
  marginTop?: number | 'auto' | undefined;
  marginRight?: number | 'auto' | undefined;
  marginBottom?: number | 'auto' | undefined;
  marginLeft?: number | 'auto' | undefined;
  /** `hidden` clips descendants to the box's padding box. */
  overflow?: 'visible' | 'hidden' | undefined;
}

export const LAYOUT_KEYS: readonly (keyof LayoutProps)[] = [
  'display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'minWidth', 'minHeight',
  'maxWidth', 'maxHeight', 'aspectRatio', 'flex', 'flexDirection', 'flexWrap', 'flexGrow', 'flexShrink',
  'flexBasis', 'justifyContent', 'alignItems', 'alignSelf', 'alignContent', 'gap', 'rowGap', 'columnGap',
  'padding', 'paddingX', 'paddingY', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'margin',
  'marginX', 'marginY', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'overflow',
];

const FLEX_DIRECTION: Record<FlexDirectionValue, FlexDirection> = {
  row: FlexDirection.Row,
  column: FlexDirection.Column,
  'row-reverse': FlexDirection.RowReverse,
  'column-reverse': FlexDirection.ColumnReverse,
};
const WRAP: Record<FlexWrapValue, Wrap> = { nowrap: Wrap.NoWrap, wrap: Wrap.Wrap, 'wrap-reverse': Wrap.WrapReverse };
const JUSTIFY: Record<JustifyContentValue, Justify> = {
  'flex-start': Justify.FlexStart,
  center: Justify.Center,
  'flex-end': Justify.FlexEnd,
  'space-between': Justify.SpaceBetween,
  'space-around': Justify.SpaceAround,
  'space-evenly': Justify.SpaceEvenly,
};
const ALIGN: Record<AlignSelfValue | AlignContentValue, Align> = {
  auto: Align.Auto,
  'flex-start': Align.FlexStart,
  center: Align.Center,
  'flex-end': Align.FlexEnd,
  stretch: Align.Stretch,
  baseline: Align.Baseline,
  'space-between': Align.SpaceBetween,
  'space-around': Align.SpaceAround,
  'space-evenly': Align.SpaceEvenly,
};

let config: ReturnType<typeof Yoga.Config.create> | undefined;
let liveNodes = 0;

function getConfig(): ReturnType<typeof Yoga.Config.create> {
  if (config === undefined) {
    config = Yoga.Config.create();
    config.setUseWebDefaults(true);
    config.setPointScaleFactor(1);
  }
  return config;
}

/** Create a yoga node with Y-TUI's (web-like) defaults. */
export function createYogaNode(): YogaNode {
  liveNodes++;
  return Yoga.Node.create(getConfig());
}

/** Free a yoga node (children must already be detached or freed). */
export function freeYogaNode(node: YogaNode): void {
  liveNodes--;
  node.free();
}

/** Number of yoga nodes currently allocated by Y-TUI (for leak tests). */
export function liveYogaNodes(): number {
  return liveNodes;
}

function pick<T>(...values: (T | undefined)[]): T | undefined {
  for (const v of values) if (v !== undefined) return v;
  return undefined;
}

/**
 * Apply layout props to a yoga node. Undefined props reset to defaults.
 * `defaultShrink` is the flex-shrink used when neither `flexShrink` nor `flex` is set.
 */
export function applyLayout(
  node: YogaNode,
  p: LayoutProps,
  border: { top: number; right: number; bottom: number; left: number },
  defaultShrink = 1,
): void {
  node.setDisplay(p.display === 'none' ? Display.None : Display.Flex);
  node.setPositionType(p.position === 'absolute' ? PositionType.Absolute : PositionType.Relative);
  node.setPosition(Edge.Top, p.top);
  node.setPosition(Edge.Right, p.right);
  node.setPosition(Edge.Bottom, p.bottom);
  node.setPosition(Edge.Left, p.left);
  node.setWidth(p.width);
  node.setHeight(p.height);
  node.setMinWidth(p.minWidth);
  node.setMinHeight(p.minHeight);
  node.setMaxWidth(p.maxWidth);
  node.setMaxHeight(p.maxHeight);
  node.setAspectRatio(p.aspectRatio);
  node.setFlexDirection(FLEX_DIRECTION[p.flexDirection ?? 'row']);
  node.setFlexWrap(WRAP[p.flexWrap ?? 'nowrap']);
  node.setFlexGrow(pick(p.flexGrow, p.flex !== undefined && p.flex > 0 ? p.flex : undefined));
  node.setFlexShrink(pick(p.flexShrink, p.flex !== undefined ? (p.flex > 0 ? 1 : 0) : undefined, defaultShrink));
  node.setFlexBasis(pick<DimensionAuto>(p.flexBasis, p.flex !== undefined && p.flex > 0 ? 0 : undefined));
  node.setJustifyContent(JUSTIFY[p.justifyContent ?? 'flex-start']);
  node.setAlignItems(ALIGN[p.alignItems ?? 'stretch']);
  node.setAlignSelf(ALIGN[p.alignSelf ?? 'auto']);
  node.setAlignContent(ALIGN[p.alignContent ?? 'stretch']);
  node.setGap(Gutter.All, p.gap);
  node.setGap(Gutter.Row, p.rowGap);
  node.setGap(Gutter.Column, p.columnGap);
  node.setPadding(Edge.Top, pick(p.paddingTop, p.paddingY, p.padding));
  node.setPadding(Edge.Bottom, pick(p.paddingBottom, p.paddingY, p.padding));
  node.setPadding(Edge.Left, pick(p.paddingLeft, p.paddingX, p.padding));
  node.setPadding(Edge.Right, pick(p.paddingRight, p.paddingX, p.padding));
  node.setMargin(Edge.Top, pick(p.marginTop, p.marginY, p.margin));
  node.setMargin(Edge.Bottom, pick(p.marginBottom, p.marginY, p.margin));
  node.setMargin(Edge.Left, pick(p.marginLeft, p.marginX, p.margin));
  node.setMargin(Edge.Right, pick(p.marginRight, p.marginX, p.margin));
  node.setOverflow(p.overflow === 'hidden' ? Overflow.Hidden : Overflow.Visible);
  node.setBorder(Edge.Top, border.top);
  node.setBorder(Edge.Right, border.right);
  node.setBorder(Edge.Bottom, border.bottom);
  node.setBorder(Edge.Left, border.left);
}

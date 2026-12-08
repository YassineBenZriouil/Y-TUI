import { createElement, type ReactNode, type Ref } from 'react';
import type { BorderStyle } from '../core/borders.js';
import type { BoxEventProps, BoxHostProps, YElement } from '../core/dom.js';
import type { LayoutProps } from '../core/styles.js';
import { useTheme } from '../theme/ThemeProvider.js';
import { resolveColor, type ColorValue } from '../theme/theme.js';

/** Props of `<Box>`: CSS-like flexbox layout, colours, borders, events and focus. */
export interface BoxProps extends LayoutProps, BoxEventProps {
  children?: ReactNode;
  /** Receives the host element (`getRect()`, `focus()`, `blur()`, `id`). */
  ref?: Ref<YElement>;
  /** Background fill of the whole border box. Translucent colours blend over what is below. */
  bg?: ColorValue | undefined;
  /** Alias of `bg`. */
  backgroundColor?: ColorValue | undefined;
  /**
   * Like CSS `background-clip`: `border-box` (default) fills under the border
   * too; `padding-box` fills only inside it, which looks cleaner with rounded
   * borders (the corners stay on the parent's background).
   */
  backgroundClip?: 'border-box' | 'padding-box' | undefined;
  /** Text colour inherited by descendant `<Text>` (and the default border colour), like CSS `color`. */
  color?: ColorValue | undefined;
  /** Border line style. Each visible side takes one cell. */
  borderStyle?: BorderStyle | undefined;
  /** Colour of all border sides. Defaults to the inherited text colour (CSS `currentColor`). */
  borderColor?: ColorValue | undefined;
  borderTopColor?: ColorValue | undefined;
  borderRightColor?: ColorValue | undefined;
  borderBottomColor?: ColorValue | undefined;
  borderLeftColor?: ColorValue | undefined;
  /** Set a side to `false` to hide it (all sides show by default when `borderStyle` is set). */
  borderTop?: boolean | undefined;
  borderRight?: boolean | undefined;
  borderBottom?: boolean | undefined;
  borderLeft?: boolean | undefined;
  /** Paint order among siblings; higher paints later (on top) and wins hit-testing. */
  zIndex?: number | undefined;
  /** `none` makes this box transparent to the mouse (its children still receive events). */
  pointerEvents?: 'auto' | 'none' | undefined;
  /** Scroll offset of the children, in cells (combine with `overflow="hidden"`). */
  scrollTop?: number | undefined;
  scrollLeft?: number | undefined;
  /** Can receive keyboard focus (Tab order = tree order). */
  focusable?: boolean | undefined;
  /** Like HTML: > 0 comes first in Tab order, 0 is tree order, -1 is focusable only by click or code. Implies `focusable`. */
  tabIndex?: number | undefined;
  /** Focus this box when it mounts. */
  autoFocus?: boolean | undefined;
  /** Keep Tab focus inside this box while it is mounted (modals). Focus is restored on unmount. */
  trapFocus?: boolean | undefined;
  /** Not focusable and receives no synthesised clicks. */
  disabled?: boolean | undefined;
  /** Identifier for `useFocusManager().focus(id)`. */
  id?: string | undefined;
}

/** The layout primitive: a flexbox container (row by default, like CSS). */
export function Box(props: BoxProps): ReactNode {
  const theme = useTheme();
  const {
    children,
    ref,
    bg,
    backgroundColor,
    color,
    borderColor,
    borderTopColor,
    borderRightColor,
    borderBottomColor,
    borderLeftColor,
    ...rest
  } = props;
  const all = resolveColor(borderColor, theme);
  const host: BoxHostProps & { ref?: Ref<YElement> } = {
    ...rest,
    bg: resolveColor(bg ?? backgroundColor, theme),
    color: resolveColor(color, theme),
    borderColors: {
      top: resolveColor(borderTopColor, theme) ?? all,
      right: resolveColor(borderRightColor, theme) ?? all,
      bottom: resolveColor(borderBottomColor, theme) ?? all,
      left: resolveColor(borderLeftColor, theme) ?? all,
    },
  };
  if (ref !== undefined) host.ref = ref;
  return createElement('ytui-box', host, children);
}

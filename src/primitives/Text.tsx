import { createContext, createElement, useContext, type ReactNode } from 'react';
import type { SpanHostProps, SpanStyle, TextHostProps } from '../core/dom.js';
import type { TextWrap } from '../core/text-layout.js';
import { useTheme } from '../theme/ThemeProvider.js';
import { resolveColor, type ColorValue } from '../theme/theme.js';

const InsideText = createContext(false);

/** Props of `<Text>`. Nested `<Text>` elements become inline spans that inherit and override styles. */
export interface TextProps {
  children?: ReactNode;
  /** Foreground colour. Defaults to the inherited colour (nearest `<Box color>` or the theme's `text`). */
  color?: ColorValue | undefined;
  /** Background behind the glyphs only (use `<Box bg>` to fill an area). */
  bg?: ColorValue | undefined;
  /** Alias of `bg`. */
  backgroundColor?: ColorValue | undefined;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  underline?: boolean | undefined;
  dim?: boolean | undefined;
  strikethrough?: boolean | undefined;
  inverse?: boolean | undefined;
  /**
   * Make the text an OSC 8 terminal hyperlink (Cmd/Ctrl+click opens it in
   * terminals that support it; elsewhere it is plain text). Inherited by
   * nested spans. Does not add an underline by itself; SVG export draws
   * linked text underlined.
   */
  href?: string | undefined;
  /** Overflow handling: word wrap (default) or an ellipsis at the end, middle or start. Outer `<Text>` only. */
  wrap?: TextWrap | undefined;
  /** Horizontal alignment of lines inside the text box. Outer `<Text>` only. */
  align?: 'left' | 'center' | 'right' | undefined;
  /** Horizontal colour gradient across the text box (two or more stops). Spans with their own `color` keep it. Outer `<Text>` only. */
  gradient?: readonly ColorValue[] | undefined;
}

/** Styled text. Strings must always be inside a `<Text>`. */
export function Text(props: TextProps): ReactNode {
  const theme = useTheme();
  const nested = useContext(InsideText);
  const style: SpanStyle = {
    fg: resolveColor(props.color, theme),
    bg: resolveColor(props.bg ?? props.backgroundColor, theme),
    bold: props.bold,
    italic: props.italic,
    underline: props.underline,
    dim: props.dim,
    strikethrough: props.strikethrough,
    inverse: props.inverse,
    href: props.href,
  };
  if (nested) {
    const span: SpanHostProps = { style };
    return createElement('ytui-span', span, props.children);
  }
  const host: TextHostProps = {
    style,
    wrap: props.wrap ?? 'wrap',
    align: props.align ?? 'left',
    gradient: props.gradient?.map((c) => resolveColor(c, theme)),
  };
  return createElement(InsideText.Provider, { value: true }, createElement('ytui-text', host, props.children));
}

/** Line breaks inside a `<Text>`. */
export function Newline({ count = 1 }: { count?: number }): ReactNode {
  return '\n'.repeat(Math.max(0, count));
}

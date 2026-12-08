import type { ReactNode } from 'react';
import { stringWidth } from '../../core/width.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import { Box } from '../../primitives/Box.js';
import { Text, type TextProps } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { textContent } from './textContent.js';

/** Props of `<Paragraph>`: all `<Text>` props. */
export type ParagraphProps = TextProps;

/** Body copy: wrapping text in `textSecondary`. A `<Text>`, so it can hold inline spans (`<Code>`, `<Kbd>`). */
export function Paragraph({ color, ...rest }: ParagraphProps): ReactNode {
  return <Text color={color ?? 'textSecondary'} {...rest} />;
}

/** Props of `<Caption>`: all `<Text>` props. */
export type CaptionProps = TextProps;

/** Small print, metadata and helper text in `textMuted`. */
export function Caption({ color, ...rest }: CaptionProps): ReactNode {
  return <Text color={color ?? 'textMuted'} {...rest} />;
}

/** Props of `<Label>`. */
export interface LabelProps extends Omit<TextProps, 'children'> {
  children?: ReactNode;
  /** Spaces between letters (default 1, YBZ's tracked micro label). Words get three times as much. */
  letterSpacing?: number | undefined;
}

/**
 * Uppercase, tracked micro label (YBZ `label`): section titles, field labels,
 * stat captions. Write the source in sentence case; it is uppercased here.
 */
export function Label({ children, letterSpacing = 1, color, ...rest }: LabelProps): ReactNode {
  const spacing = Math.max(0, Math.floor(letterSpacing));
  const text = textContent(children).toUpperCase();
  const tracked = spacing === 0 ? text : text.split(' ').map((w) => Array.from(w).join(' '.repeat(spacing))).join(' '.repeat(spacing * 3));
  return (
    <Text color={color ?? 'textMuted'} {...rest}>
      {tracked}
    </Text>
  );
}

/** Props of `<Code>`. */
export interface CodeProps extends Omit<TextProps, 'children'> {
  children?: ReactNode;
  /** `inline` (default): a padded span usable inside `<Paragraph>`. `block`: a filled box, one line per `\n`. */
  variant?: 'inline' | 'block' | undefined;
  /** Text colour. Default `text`. */
  color?: ColorValue | undefined;
  /** Fill. Default `active`. */
  bg?: ColorValue | undefined;
}

/** Monospace-looking code: an inline span or a filled block. */
export function Code({ children, variant = 'inline', color, bg, backgroundColor, ...rest }: CodeProps): ReactNode {
  const fill = bg ?? backgroundColor ?? 'active';
  if (variant === 'block') {
    return (
      <Box flexDirection="column" bg={fill} paddingX={2} paddingY={1}>
        <Text color={color ?? 'text'} {...rest}>
          {children}
        </Text>
      </Box>
    );
  }
  return (
    <Text color={color ?? 'text'} bg={fill} {...rest}>
      {` ${textContent(children)} `}
    </Text>
  );
}

/** Props of `<Kbd>`. */
export interface KbdProps extends Omit<TextProps, 'children'> {
  /** Key label, for example `"Ctrl+K"` or `"⏎"`. */
  children?: ReactNode;
  /** Several keys, drawn as one chip each joined by `+` (for example `['Ctrl', 'Shift', 'P']`). */
  keys?: readonly string[] | undefined;
  /** Key label colour. Default `textSecondary`. */
  color?: ColorValue | undefined;
  /** Key fill. Default `active`. */
  bg?: ColorValue | undefined;
  /** Colour of the `+` between keys. Default `textMuted`. */
  separatorColor?: ColorValue | undefined;
}

/** A keyboard key chip. A `<Text>` span, so it works inline. */
export function Kbd({ children, keys, color, bg, backgroundColor, separatorColor, ...rest }: KbdProps): ReactNode {
  const list = keys ?? [textContent(children)];
  const fill = bg ?? backgroundColor ?? 'active';
  return (
    <Text {...rest}>
      {list.map((k, i) => (
        <Text key={i}>
          {i > 0 ? <Text color={separatorColor ?? 'textMuted'}>+</Text> : null}
          <Text color={color ?? 'textSecondary'} bg={fill} bold>
            {` ${k} `}
          </Text>
        </Text>
      ))}
    </Text>
  );
}

/** Props of `<Link>`. */
export interface LinkProps {
  children?: ReactNode;
  /** Called on click, or Enter / Space while focused. */
  onClick?: (() => void) | undefined;
  /**
   * URL emitted as an OSC 8 terminal hyperlink. With `href` and no `onClick`,
   * a plain click does nothing in the app; the terminal opens the link on
   * Cmd+click (macOS) or Ctrl+click (some terminals need Shift held while
   * mouse reporting is on). Where hyperlinks are unsupported it is plain text.
   */
  href?: string | undefined;
  disabled?: boolean | undefined;
  /** `hover` (default): underline on hover and focus. `always` or `none`. */
  underline?: 'hover' | 'always' | 'none' | undefined;
  /** Rest colour. Default `textSecondary`. */
  color?: ColorValue | undefined;
  /** Hover and focus colour. Default `text`. */
  hoverColor?: ColorValue | undefined;
  /** Fill while focused. Default `active`. */
  focusBg?: ColorValue | undefined;
  /** Colour when disabled. Default `textDisabled`. */
  disabledColor?: ColorValue | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
}

/**
 * A focusable, clickable text link (no blue: YBZ). It is a box, so place it in
 * a row (`<HStack>`) next to text rather than inside a `<Text>`.
 */
export function Link({ children, onClick, href, disabled = false, underline = 'hover', color, hoverColor, focusBg, disabledColor, autoFocus, tabIndex, id }: LinkProps): ReactNode {
  const { isFocused, focusProps } = useFocus({ autoFocus, disabled, tabIndex, id });
  const [hovered, hoverProps] = useHover();
  const active = !disabled && (hovered || isFocused);
  const label = textContent(children);
  return (
    <Box
      {...focusProps}
      {...hoverProps}
      flexShrink={0}
      width={stringWidth(label)}
      onClick={
        disabled || onClick === undefined
          ? undefined
          : () => {
              onClick();
            }
      }
    >
      <Text
        wrap="truncate-end"
        color={disabled ? (disabledColor ?? 'textDisabled') : active ? (hoverColor ?? 'text') : (color ?? 'textSecondary')}
        underline={!disabled && (underline === 'always' || (underline === 'hover' && active))}
        bg={isFocused && !disabled ? (focusBg ?? 'active') : undefined}
        href={disabled ? undefined : href}
      >
        {label}
      </Text>
    </Box>
  );
}

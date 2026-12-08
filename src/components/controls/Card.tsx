import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { MouseEvent } from '../../core/events.js';
import type { Dimension } from '../../core/styles.js';
import type { BorderStyle } from '../../core/borders.js';

export type CardVariant = 'default' | 'outlined' | 'elevated';

export interface CardProps {
  children?: ReactNode;
  /** `default` (card surface, hairline edge), `outlined` (no fill, visible edge), `elevated` (surface, visible edge, header band). */
  variant?: CardVariant | undefined;
  /** Small uppercase label above the title. */
  eyebrow?: ReactNode;
  /** Bold heading. */
  title?: ReactNode;
  /** Muted line under the title. */
  subtitle?: ReactNode;
  /** Replaces the whole header (eyebrow, title, subtitle). */
  header?: ReactNode;
  /** Content on the right of the header (a badge, a button, a value). */
  headerRight?: ReactNode;
  /** Footer, separated from the body by a hairline. */
  footer?: ReactNode;
  /** Draw a hairline under the header. Default true for `elevated`. */
  divider?: boolean | undefined;
  /** Make the whole card one button: hover edge, focus ring, Enter / Space / click fire `onClick`. Implied by `onClick`. */
  interactive?: boolean | undefined;
  onClick?: ((event: MouseEvent) => void) | undefined;
  /** Selected look (active fill, full-contrast edge), for a card in a picker. */
  selected?: boolean | undefined;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  width?: Dimension | undefined;
  height?: Dimension | undefined;
  minWidth?: Dimension | undefined;
  maxWidth?: Dimension | undefined;
  minHeight?: Dimension | undefined;
  flexGrow?: number | undefined;
  flexShrink?: number | undefined;
  flexBasis?: Dimension | undefined;
  alignSelf?: 'auto' | 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline' | undefined;
  /** Horizontal padding inside the edge. Default 2. */
  paddingX?: number | undefined;
  /** Vertical padding inside the edge. Default 1. */
  paddingY?: number | undefined;
  /** Gap between header, body and footer. Default 1. */
  gap?: number | undefined;
  /** Direction of the body children. Default `column`. */
  flexDirection?: 'row' | 'column' | undefined;
  /** Edge line style. Default the theme's (`rounded`). */
  borderStyle?: BorderStyle | undefined;
  /** Surface colour. */
  bg?: ColorValue | undefined;
  /** Edge colour. */
  borderColor?: ColorValue | undefined;
  /** Edge colour while hovered (interactive cards). */
  hoverBorderColor?: ColorValue | undefined;
  /** Edge colour while focused. */
  focusColor?: ColorValue | undefined;
  /** Default text colour inside the card. */
  color?: ColorValue | undefined;
  /** Title colour. */
  titleColor?: ColorValue | undefined;
  /** Subtitle and eyebrow colour. */
  mutedColor?: ColorValue | undefined;
  /** Surface while selected (`active`). */
  selectedBg?: ColorValue | undefined;
  /** Edge while selected (`text`). */
  selectedBorderColor?: ColorValue | undefined;
  /** Surface while pressed (`active`). */
  pressedBg?: ColorValue | undefined;
  /** Divider colour. */
  dividerColor?: ColorValue | undefined;
}

function Divider({ color }: { color: ColorValue }): ReactNode {
  return <Box borderStyle="single" borderTop borderBottom={false} borderLeft={false} borderRight={false} borderColor={color} flexShrink={0} />;
}

/**
 * A card: a rounded surface that groups content, with optional header
 * (eyebrow, title, subtitle, right slot) and footer. Pass `onClick` (or
 * `interactive`) to make the whole card a button.
 *
 * ```tsx
 * <Card title="Revenue" subtitle="Last 30 days" footer={<Text>Updated now</Text>}>
 *   <Text bold>$48,210</Text>
 * </Card>
 * ```
 */
export function Card(props: CardProps): ReactNode {
  const {
    children,
    variant = 'default',
    eyebrow,
    title,
    subtitle,
    header,
    headerRight,
    footer,
    selected = false,
    disabled = false,
    onClick,
    paddingX = 2,
    paddingY = 1,
    gap = 1,
    flexDirection = 'column',
  } = props;
  const theme = useTheme();
  const interactive = (props.interactive ?? onClick !== undefined) && !disabled;
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled: !interactive, tabIndex: props.tabIndex, id: props.id });
  const [hovered, hoverProps] = useHover();
  const [pressed, setPressed] = useState(false);

  const baseBorder: ColorValue = variant === 'default' ? 'borderSubtle' : 'borderInput';
  const borderColor: ColorValue =
    interactive && isFocused
      ? (props.focusColor ?? 'focusRing')
      : selected
        ? (props.selectedBorderColor ?? 'text')
        : interactive && hovered
          ? (props.hoverBorderColor ?? (variant === 'default' ? 'borderInput' : 'textGhost'))
          : (props.borderColor ?? baseBorder);
  const baseBg: ColorValue | undefined = props.bg ?? (variant === 'outlined' ? undefined : variant === 'elevated' ? 'elevated' : 'card');
  const bg = interactive && pressed ? (props.pressedBg ?? 'active') : selected ? (props.selectedBg ?? 'active') : baseBg;
  const divider = props.divider ?? variant === 'elevated';
  const dividerColor = props.dividerColor ?? 'borderInput';
  const muted = props.mutedColor ?? 'textMuted';

  const hasHeader = header !== undefined || title !== undefined || subtitle !== undefined || eyebrow !== undefined || headerRight !== undefined;
  const headerEl = hasHeader ? (
    header ?? (
      <Box flexShrink={0} gap={2}>
        <Box flexDirection="column" flexGrow={1} flexShrink={1}>
          {eyebrow !== undefined ? typeof eyebrow === 'string' ? <Text color={muted}>{eyebrow.toUpperCase()}</Text> : eyebrow : null}
          {title !== undefined ? (
            typeof title === 'string' ? (
              <Text bold color={props.titleColor ?? (disabled ? 'textDisabled' : 'text')} wrap="truncate">
                {title}
              </Text>
            ) : (
              title
            )
          ) : null}
          {subtitle !== undefined ? typeof subtitle === 'string' ? <Text color={muted}>{subtitle}</Text> : subtitle : null}
        </Box>
        {headerRight !== undefined ? <Box flexShrink={0}>{typeof headerRight === 'string' ? <Text color={muted}>{headerRight}</Text> : headerRight}</Box> : null}
      </Box>
    )
  ) : null;

  const events = interactive
    ? {
        ...focusProps,
        ...hoverProps,
        onMouseDown: () => {
          setPressed(true);
        },
        onMouseUp: () => {
          setPressed(false);
        },
        onMouseLeave: (e: MouseEvent) => {
          setPressed(false);
          hoverProps.onMouseLeave(e);
        },
        onClick: (e: MouseEvent) => {
          onClick?.(e);
        },
      }
    : {};

  const layout = {
    ...(props.width !== undefined ? { width: props.width } : {}),
    ...(props.height !== undefined ? { height: props.height } : {}),
    ...(props.minWidth !== undefined ? { minWidth: props.minWidth } : {}),
    ...(props.maxWidth !== undefined ? { maxWidth: props.maxWidth } : {}),
    ...(props.minHeight !== undefined ? { minHeight: props.minHeight } : {}),
    ...(props.flexGrow !== undefined ? { flexGrow: props.flexGrow } : {}),
    ...(props.flexShrink !== undefined ? { flexShrink: props.flexShrink } : {}),
    ...(props.flexBasis !== undefined ? { flexBasis: props.flexBasis } : {}),
    ...(props.alignSelf !== undefined ? { alignSelf: props.alignSelf } : {}),
  };

  return (
    <Box
      {...events}
      {...layout}
      flexDirection="column"
      borderStyle={props.borderStyle ?? theme.borderStyle}
      borderColor={borderColor}
      bg={bg}
      backgroundClip="padding-box"
      color={props.color ?? (disabled ? 'textDisabled' : 'textSecondary')}
      paddingX={paddingX}
      paddingY={paddingY}
      gap={gap}
    >
      {headerEl !== null && divider ? (
        <Box flexDirection="column" flexShrink={0}>
          {headerEl}
          <Divider color={dividerColor} />
        </Box>
      ) : (
        headerEl
      )}
      {children !== undefined && children !== null ? (
        <Box flexDirection={flexDirection} flexGrow={1} gap={flexDirection === 'row' ? 2 : 0}>
          {typeof children === 'string' ? <Text>{children}</Text> : children}
        </Box>
      ) : null}
      {footer !== undefined ? (
        <Box flexDirection="column" flexShrink={0}>
          <Divider color={dividerColor} />
          <Box color={muted} gap={1}>
            {typeof footer === 'string' ? <Text>{footer}</Text> : footer}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}

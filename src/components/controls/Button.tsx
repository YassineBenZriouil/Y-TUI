import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { MouseEvent } from '../../core/events.js';
import type { Dimension } from '../../core/styles.js';
import { blendColor, useSpinner } from './internal.js';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  /** The label. Usually a short verb: *Save*, *Copy summary*. */
  children?: ReactNode;
  /** `primary` (filled, one per context), `secondary` (outlined), `ghost` (borderless), `danger` (outlined in red). Default `secondary`. */
  variant?: ButtonVariant | undefined;
  /** `sm` is one row; `md` (default) and `lg` are three rows with an edge. */
  size?: ButtonSize | undefined;
  /** Not focusable, not clickable, dimmed. */
  disabled?: boolean | undefined;
  /** Shows a spinner in place of the icon and ignores clicks. */
  loading?: boolean | undefined;
  /** A glyph or element left of the label (for example `'+'` or `'↓'`). */
  icon?: ReactNode;
  /** A glyph or element right of the label (for example `'→'`). */
  iconRight?: ReactNode;
  /** Fired by a mouse click, or Enter / Space while focused. */
  onClick?: ((event: MouseEvent) => void) | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Width in cells or a percentage; the label is centred. */
  width?: Dimension | undefined;
  /** Stretch to the container width. */
  fullWidth?: boolean | undefined;
  /** Fill colour (primary: `primary`; others: none). */
  bg?: ColorValue | undefined;
  /** Label colour. */
  color?: ColorValue | undefined;
  /** Edge colour (secondary: `borderInput`, danger: `danger`). */
  borderColor?: ColorValue | undefined;
  /** Edge colour while focused (`focusRing`). */
  focusColor?: ColorValue | undefined;
  /** Fill while hovered (`hover`). */
  hoverBg?: ColorValue | undefined;
  /** Fill while pressed (`active`). */
  pressedBg?: ColorValue | undefined;
}

interface Paint {
  fill: string | undefined;
  label: string;
  edge: string | undefined;
  bold: boolean;
}

/**
 * A button. Variants follow the YBZ Design System: one filled `primary` per
 * context, `secondary` outlined, `ghost` borderless, `danger` outlined in red
 * (never filled). Mouse click, Enter and Space all fire `onClick`.
 *
 * ```tsx
 * <Button variant="primary" onClick={save}>Save</Button>
 * ```
 */
export function Button(props: ButtonProps): ReactNode {
  const {
    children,
    variant = 'secondary',
    size = 'md',
    disabled = false,
    loading = false,
    icon,
    iconRight,
    onClick,
    autoFocus,
    tabIndex,
    id,
    width,
    fullWidth = false,
  } = props;
  const theme = useTheme();
  const { isFocused, focusProps } = useFocus({ autoFocus, disabled, tabIndex, id });
  const [hovered, hoverProps] = useHover();
  const [pressed, setPressed] = useState(false);
  const spinner = useSpinner(loading);
  const c = (v: ColorValue): string => blendColor(theme, v, v, 0);

  const paint = ((): Paint => {
    if (disabled) {
      const fill = variant === 'primary' ? blendColor(theme, 'bg', props.bg ?? 'primary', 0.3) : undefined;
      return {
        fill,
        label: variant === 'primary' ? blendColor(theme, 'bg', props.color ?? 'primaryText', 0.6) : c('textDisabled'),
        edge: variant === 'ghost' ? undefined : variant === 'primary' ? fill : c('borderSubtle'),
        bold: false,
      };
    }
    if (variant === 'primary') {
      const base = props.bg ?? 'primary';
      const fill = pressed ? blendColor(theme, 'bg', base, 0.65) : hovered ? blendColor(theme, 'bg', base, 0.85) : c(base);
      return { fill, label: c(props.color ?? 'primaryText'), edge: isFocused ? c(props.color ?? 'primaryText') : fill, bold: true };
    }
    const hoverFill = props.hoverBg ?? 'hover';
    const fill = pressed ? c(props.pressedBg ?? 'active') : hovered ? c(hoverFill) : props.bg !== undefined ? c(props.bg) : undefined;
    if (variant === 'danger') {
      // Focus keeps the red edge (it carries meaning) and makes it heavy.
      return { fill, label: c(props.color ?? 'text'), edge: c(isFocused && props.focusColor !== undefined ? props.focusColor : (props.borderColor ?? 'danger')), bold: isFocused };
    }
    if (variant === 'ghost') {
      return {
        fill,
        label: c(props.color ?? (hovered || isFocused ? 'text' : 'textMuted')),
        edge: isFocused ? c(props.focusColor ?? 'focusRing') : undefined,
        bold: isFocused,
      };
    }
    return {
      fill,
      label: c(props.color ?? (hovered || isFocused ? 'text' : 'textSecondary')),
      edge: isFocused ? c(props.focusColor ?? 'focusRing') : hovered ? c('textGhost') : c(props.borderColor ?? 'borderInput'),
      bold: isFocused,
    };
  })();

  const lead = loading ? spinner : icon;
  const content = (
    <>
      {lead !== undefined && lead !== null ? typeof lead === 'string' ? <Text>{lead}</Text> : lead : null}
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text bold={paint.bold} underline={size === 'sm' && isFocused} wrap="truncate">
          {children}
        </Text>
      ) : (
        children
      )}
      {iconRight !== undefined && iconRight !== null ? typeof iconRight === 'string' ? <Text>{iconRight}</Text> : iconRight : null}
    </>
  );

  const interactive = !disabled && !loading;
  const handlers = {
    ...focusProps,
    ...hoverProps,
    onMouseDown: () => {
      if (interactive) setPressed(true);
    },
    onMouseUp: () => {
      setPressed(false);
    },
    onMouseLeave: (e: MouseEvent) => {
      setPressed(false);
      hoverProps.onMouseLeave(e);
    },
    ...(onClick !== undefined
      ? {
          onClick: (e: MouseEvent) => {
            if (interactive) onClick(e);
          },
        }
      : {}),
  };
  const sizing = {
    ...(width !== undefined ? { width } : {}),
    ...(fullWidth ? { flexGrow: 1, alignSelf: 'stretch' as const } : {}),
  };

  if (size === 'sm') {
    // One row. Filled variants get half-block caps so the fill reads as a pill.
    // Secondary gets a quiet pill so it still reads as a button without an edge.
    const capColor = paint.fill ?? (variant === 'secondary' && !disabled ? c(props.borderColor ?? 'borderInput') : undefined);
    return (
      <Box {...handlers} {...sizing} flexShrink={0} height={1} color={paint.label}>
        {capColor !== undefined ? <Text color={capColor}>▐</Text> : <Text> </Text>}
        <Box bg={capColor} gap={1} justifyContent="center" flexGrow={fullWidth || width !== undefined ? 1 : 0}>
          {variant === 'danger' && !disabled ? <Text color={paint.edge}>●</Text> : null}
          {content}
        </Box>
        {capColor !== undefined ? <Text color={capColor}>▌</Text> : <Text> </Text>}
      </Box>
    );
  }

  const rows = size === 'lg' ? 5 : 3;
  if (variant === 'primary' && !isFocused && paint.fill !== undefined) {
    // A filled pill: half-block rows above and below the label row line up with
    // the middle of the neighbouring buttons' edges, so all variants read the
    // same height. Focus swaps it for the solid block with an inner ring.
    const edgeRow = (glyph: string, pos: { top: number } | { bottom: number }): ReactNode => (
      <Box position="absolute" left={0} right={0} height={1} overflow="hidden" {...pos}>
        <Text color={paint.fill}>
          {glyph.repeat(400)}
        </Text>
      </Box>
    );
    return (
      <Box {...handlers} {...sizing} flexShrink={0} height={rows} flexDirection="column">
        {edgeRow('▄', { top: 0 })}
        <Box
          marginY={1}
          flexGrow={1}
          bg={paint.fill}
          color={paint.label}
          paddingX={size === 'lg' ? 5 : 3}
          gap={1}
          justifyContent="center"
          alignItems="center"
        >
          {content}
        </Box>
        {edgeRow('▀', { bottom: 0 })}
      </Box>
    );
  }

  return (
    <Box
      {...handlers}
      {...sizing}
      height={rows}
      flexShrink={0}
      alignItems="center"
      borderStyle={isFocused && variant === 'danger' && !disabled ? 'heavy' : theme.borderStyle}
      borderColor={paint.edge ?? 'transparent'}
      bg={paint.fill}
      color={paint.label}
      paddingX={size === 'lg' ? 4 : 2}
      paddingY={size === 'lg' ? 1 : 0}
      gap={1}
      justifyContent="center"
    >
      {content}
    </Box>
  );
}

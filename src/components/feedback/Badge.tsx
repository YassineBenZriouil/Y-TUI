import type { ReactNode } from 'react';
import type { KeyEvent } from '../../core/events.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

export type BadgeVariant = 'default' | 'solid' | 'outline' | 'muted' | 'strong' | 'danger';

export interface BadgeProps {
  children?: ReactNode;
  /**
   * YBZ chip tones: `default` (grey chip), `solid` (primary ink), `outline`
   * (bordered, 3 rows), `muted` (queued), `strong` (needs review), `danger`
   * (failed: the only red). Default `default`.
   */
  variant?: BadgeVariant | undefined;
  /** Draw a rounded border in the tone's edge colour (3 rows tall). Implied by `outline`. */
  bordered?: boolean | undefined;
  /** Text before the label, e.g. `●`. */
  icon?: string | undefined;
  color?: ColorValue | undefined;
  bg?: ColorValue | undefined;
  borderColor?: ColorValue | undefined;
}

interface Tone {
  color: ColorValue;
  bg: ColorValue | undefined;
  edge: ColorValue;
  bold: boolean;
}

const TONES: Record<BadgeVariant, Tone> = {
  default: { color: 'textSecondary', bg: 'active', edge: 'borderInput', bold: false },
  solid: { color: 'primaryText', bg: 'primary', edge: 'primary', bold: true },
  outline: { color: 'textSecondary', bg: undefined, edge: 'borderInput', bold: false },
  muted: { color: 'textMuted', bg: undefined, edge: 'borderSubtle', bold: false },
  strong: { color: 'text', bg: 'active', edge: 'text', bold: true },
  danger: { color: 'dangerText', bg: undefined, edge: 'danger', bold: true },
};

function badgeLook(variant: BadgeVariant, bordered: boolean | undefined, p: Pick<BadgeProps, 'color' | 'bg' | 'borderColor'>): Tone & { framed: boolean } {
  const tone = TONES[variant];
  const framed = bordered ?? variant === 'outline';
  return {
    color: p.color ?? tone.color,
    bg: p.bg ?? (framed ? undefined : tone.bg),
    edge: p.borderColor ?? tone.edge,
    bold: tone.bold,
    framed,
  };
}

/** A small static label: metadata, status, counts. */
export function Badge({ children, variant = 'default', bordered, icon, ...colors }: BadgeProps): ReactNode {
  const look = badgeLook(variant, bordered, colors);
  return (
    <Box
      flexShrink={0}
      bg={look.bg}
      color={look.color}
      paddingX={1}
      borderStyle={look.framed ? 'rounded' : undefined}
      borderColor={look.edge}
      backgroundClip="padding-box"
    >
      <Text bold={look.bold} wrap="truncate">
        {icon !== undefined ? `${icon} ` : ''}
        {children}
      </Text>
    </Box>
  );
}

export interface TagProps extends BadgeProps {
  /** Shows a × button. Click it, or focus the tag and press Backspace / Delete / Enter. */
  onRemove?: (() => void) | undefined;
  /** Click (or Enter / Space while focused) on the tag body. */
  onClick?: (() => void) | undefined;
  disabled?: boolean | undefined;
  /** Colour of the focused tag (focus ring). */
  focusColor?: ColorValue | undefined;
}

/** A Badge you can interact with: removable (×) and/or clickable, keyboard reachable. */
export function Tag({ onRemove, onClick, disabled = false, focusColor = 'focusRing', children, variant = 'default', bordered, icon, ...colors }: TagProps): ReactNode {
  const interactive = (onRemove !== undefined || onClick !== undefined) && !disabled;
  const { isFocused, focusProps } = useFocus({ disabled: !interactive });
  const [hovered, hoverProps] = useHover();
  const [xHovered, xHoverProps] = useHover();
  const look = badgeLook(variant, bordered, colors);
  const onKeyDown = (e: KeyEvent): void => {
    if (onRemove && (e.key === 'backspace' || e.key === 'delete' || (e.key === 'enter' && !onClick))) {
      e.stopPropagation();
      e.preventDefault();
      onRemove();
    }
  };
  const bg = isFocused ? focusColor : hovered && interactive ? 'hover' : look.bg;
  const color = disabled ? 'textDisabled' : isFocused ? 'bg' : look.color;
  return (
    <Box
      {...(interactive ? focusProps : {})}
      {...hoverProps}
      flexShrink={0}
      bg={look.framed && !isFocused ? undefined : bg}
      color={color}
      paddingLeft={1}
      paddingRight={onRemove ? 0 : 1}
      borderStyle={look.framed ? 'rounded' : undefined}
      borderColor={isFocused ? focusColor : look.edge}
      backgroundClip="padding-box"
      onKeyDown={interactive ? onKeyDown : undefined}
      onClick={interactive ? (onClick ?? (() => undefined)) : undefined}
    >
      <Text bold={look.bold} wrap="truncate">
        {icon !== undefined ? `${icon} ` : ''}
        {children}
      </Text>
      {onRemove ? (
        <Box
          {...xHoverProps}
          paddingX={1}
          onClick={(e) => {
            e.stopPropagation();
            if (!disabled) onRemove();
          }}
        >
          <Text bold={xHovered} color={xHovered && !isFocused ? 'text' : undefined}>
            ×
          </Text>
        </Box>
      ) : null}
    </Box>
  );
}

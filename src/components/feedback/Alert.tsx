import type { ReactNode } from 'react';
import { useFocus, useHover } from '../../hooks/hooks.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  /** `error` is the only red one (YBZ); the others are grey levels with an icon. Default `info`. */
  variant?: AlertVariant | undefined;
  title?: ReactNode | undefined;
  /** Body text or content. */
  children?: ReactNode;
  /** Icon glyph; `null` hides it. Default per variant: i ✓ ! ✕ (or the system code with `voice="system"`). */
  icon?: string | null | undefined;
  /**
   * How the tone is marked: `icon` (default) or `system`, a terse retro
   * status code in place of the icon: `INFO`, `OK`, `WARN`, `ERR`.
   */
  voice?: 'icon' | 'system' | undefined;
  /** `box` (rounded border) or `bar` (a heavy left rule). Default `box`. */
  appearance?: 'box' | 'bar' | undefined;
  /** Buttons or links under the text. */
  actions?: ReactNode | undefined;
  /** Shows a × close button (click, or Tab to it and press Enter). */
  onClose?: (() => void) | undefined;
  width?: number | `${number}%` | undefined;
  bg?: ColorValue | undefined;
  borderColor?: ColorValue | undefined;
  iconColor?: ColorValue | undefined;
  titleColor?: ColorValue | undefined;
  color?: ColorValue | undefined;
}

const CODES: Record<AlertVariant, string> = { info: 'INFO', success: 'OK', warning: 'WARN', error: 'ERR' };

const LOOK: Record<AlertVariant, { icon: string; edge: ColorValue; iconColor: ColorValue; title: ColorValue }> = {
  info: { icon: 'i', edge: 'borderInput', iconColor: 'textSecondary', title: 'text' },
  success: { icon: '✓', edge: 'borderInput', iconColor: 'text', title: 'text' },
  warning: { icon: '!', edge: 'text', iconColor: 'text', title: 'text' },
  error: { icon: '✕', edge: 'danger', iconColor: 'danger', title: 'dangerText' },
};

function CloseButton({ onClose, color }: { onClose: () => void; color: ColorValue }): ReactNode {
  const { isFocused, focusProps } = useFocus();
  const [hovered, hoverProps] = useHover();
  return (
    <Box {...focusProps} {...hoverProps} paddingX={1} flexShrink={0} bg={isFocused ? 'focusRing' : hovered ? 'hover' : undefined} onClick={onClose}>
      <Text color={isFocused ? 'bg' : hovered ? 'text' : color}>×</Text>
    </Box>
  );
}

/** A message block for information, success, warnings and errors. */
export function Alert({
  variant = 'info',
  title,
  children,
  icon,
  voice = 'icon',
  appearance = 'box',
  actions,
  onClose,
  width,
  bg = 'card',
  borderColor,
  iconColor,
  titleColor,
  color = 'textMuted',
}: AlertProps): ReactNode {
  const look = LOOK[variant];
  const glyph = icon === undefined ? (voice === 'system' ? CODES[variant].padEnd(4) : look.icon) : icon;
  const edge = borderColor ?? look.edge;
  const bar = appearance === 'bar';
  return (
    <Box
      width={width}
      flexShrink={0}
      bg={bg}
      backgroundClip="padding-box"
      borderStyle={bar ? 'heavy' : 'rounded'}
      borderColor={edge}
      borderTop={!bar}
      borderRight={!bar}
      borderBottom={!bar}
      paddingX={bar ? 1 : 2}
      paddingY={bar ? 0 : 0}
      columnGap={2}
    >
      {glyph !== null ? (
        <Text color={iconColor ?? look.iconColor} bold>
          {glyph}
        </Text>
      ) : null}
      <Box flexDirection="column" flexGrow={1} flexShrink={1}>
        {title !== undefined ? (
          typeof title === 'string' ? (
            <Text color={titleColor ?? look.title} bold>
              {title}
            </Text>
          ) : (
            title
          )
        ) : null}
        {children === undefined ? null : typeof children === 'string' ? <Text color={color}>{children}</Text> : children}
        {actions !== undefined ? (
          <Box marginTop={1} columnGap={1}>
            {actions}
          </Box>
        ) : null}
      </Box>
      {onClose ? <CloseButton onClose={onClose} color="textMuted" /> : null}
    </Box>
  );
}

export type CalloutProps = AlertProps;

/** An inline note with a left rule: `Alert` with `appearance="bar"`. */
export function Callout(props: CalloutProps): ReactNode {
  return <Alert appearance="bar" bg="transparent" {...props} />;
}

import { useRef, useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { Portal } from '../../primitives/Portal.js';
import { useTerminalSize } from '../../hooks/hooks.js';
import { useTimeout } from '../../hooks/motion.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { LayoutRect } from '../../core/events.js';
import type { YElement } from '../../core/dom.js';
import { stringWidth } from '../../core/width.js';
import { Z } from '../controls/internal.js';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  /** The tip: a short noun or verb phrase, shortcut in parentheses: *Collapse sidebar (Ctrl+B)*. */
  content: ReactNode;
  /** The anchor. Hovering it, or focusing anything inside it, shows the tip. */
  children?: ReactNode;
  /** Preferred side; flips when there is no room. Default `top`. */
  placement?: TooltipPlacement | undefined;
  /** Hover delay in ms before showing. Default 400. Focus shows it at once. */
  delay?: number | undefined;
  /** Force it open (`true`) or closed (`false`); leave undefined for hover/focus. */
  open?: boolean | undefined;
  disabled?: boolean | undefined;
  /** Portal stacking order. Default 50. */
  zIndex?: number | undefined;
  /** Tip ground (`surface`). */
  bg?: ColorValue | undefined;
  /** Tip text (`textSecondary`). */
  color?: ColorValue | undefined;
  /** Tip edge (`borderInput`). */
  borderColor?: ColorValue | undefined;
}

/**
 * A tooltip: a small label in a portal next to its anchor, shown on hover
 * (after `delay`) and while the anchor holds keyboard focus. Not interactive.
 *
 * ```tsx
 * <Tooltip content="Delete (Ctrl+D)"><Button icon="✕" variant="ghost" /></Tooltip>
 * ```
 */
export function Tooltip(props: TooltipProps): ReactNode {
  const { content, children, placement = 'top', delay = 400, disabled = false } = props;
  const theme = useTheme();
  const term = useTerminalSize();
  const anchorRef = useRef<YElement | null>(null);
  const [anchor, setAnchor] = useState<LayoutRect | null>(null);
  const [hovered, setHovered] = useState(false);
  const [shownByHover, setShownByHover] = useState(false);
  const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null);
  const [focusInside, setFocusInside] = useState(false);

  // The hover delay is a timer on the app clock (not motion: it also runs under reduced motion).
  useTimeout(
    () => {
      setShownByHover(true);
    },
    hovered && delay > 0 && !shownByHover ? delay : null,
  );
  const hoverShown = hovered && (delay <= 0 || shownByHover);

  const open = !disabled && (props.open ?? (hoverShown || focusInside));

  let tip: ReactNode = null;
  if (open && anchor !== null) {
    const width = typeof content === 'string' ? stringWidth(content) + 4 : (measured?.width ?? 0);
    const height = typeof content === 'string' ? 3 : (measured?.height ?? 3);
    const fits = (p: TooltipPlacement): boolean =>
      p === 'top'
        ? anchor.y - height >= 0
        : p === 'bottom'
          ? anchor.y + anchor.height + height <= term.rows
          : p === 'left'
            ? anchor.x - width - 1 >= 0
            : anchor.x + anchor.width + width + 1 <= term.columns;
    const opposite: Record<TooltipPlacement, TooltipPlacement> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
    const side = fits(placement) || !fits(opposite[placement]) ? placement : opposite[placement];
    let x: number;
    let y: number;
    if (side === 'top' || side === 'bottom') {
      x = anchor.x + Math.floor((anchor.width - width) / 2);
      y = side === 'top' ? anchor.y - height : anchor.y + anchor.height;
    } else {
      y = anchor.y + Math.floor((anchor.height - height) / 2);
      x = side === 'left' ? anchor.x - width - 1 : anchor.x + anchor.width + 1;
    }
    x = Math.max(0, Math.min(x, term.columns - width));
    y = Math.max(0, Math.min(y, term.rows - height));
    tip = (
      <Portal zIndex={props.zIndex ?? Z.tooltip}>
        <Box
          position="absolute"
          left={x}
          top={y}
          pointerEvents="none"
          borderStyle={theme.borderStyle}
          borderColor={props.borderColor ?? 'borderInput'}
          bg={props.bg ?? 'surface'}
          backgroundClip="padding-box"
          paddingX={1}
          flexShrink={0}
          onLayout={(r) => {
            if (measured?.width !== r.width || measured.height !== r.height) setMeasured({ width: r.width, height: r.height });
          }}
        >
          {typeof content === 'string' ? (
            <Text color={props.color ?? 'textSecondary'} wrap="truncate">
              {content}
            </Text>
          ) : (
            content
          )}
        </Box>
      </Portal>
    );
  }

  return (
    <Box
      ref={anchorRef}
      flexShrink={0}
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
        setShownByHover(false);
      }}
      onMouseDown={() => {
        // Pressing the anchor hides a hover tip, as on the web.
        setHovered(false);
        setShownByHover(false);
      }}
      onLayout={setAnchor}
      onFocusIn={() => {
        setFocusInside(true);
      }}
      onFocusOut={(e) => {
        // Focus moving between elements inside the anchor keeps the tip.
        if (anchorRef.current?.contains(e.relatedTarget) !== true) setFocusInside(false);
      }}
    >
      {children}
      {tip}
    </Box>
  );
}

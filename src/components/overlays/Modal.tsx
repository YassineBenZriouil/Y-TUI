import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { Portal } from '../../primitives/Portal.js';
import { useHover, useInput, useTerminalSize } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { Dimension } from '../../core/styles.js';
import { Z } from '../controls/internal.js';

export type ModalSize = 'sm' | 'md' | 'lg' | 'full';

export interface ModalProps {
  /** Whether the modal is shown. Default true (render it conditionally, or toggle this). */
  open?: boolean | undefined;
  /** Called on Esc, a click on the scrim, or the close button. */
  onClose?: (() => void) | undefined;
  /** Heading. */
  title?: ReactNode;
  /** Muted line under the title. */
  description?: ReactNode;
  children?: ReactNode;
  /** Footer actions, right-aligned: Cancel (ghost) then the one primary. */
  actions?: ReactNode;
  /** Footer content on the left (a tertiary action or a note). */
  footerLeft?: ReactNode;
  /** `sm` 40, `md` 56 (default), `lg` 76 columns, `full` the whole screen minus a margin. */
  size?: ModalSize | undefined;
  /** Explicit width (overrides `size`). */
  width?: Dimension | undefined;
  /** Close on Esc. Default true. */
  closeOnEsc?: boolean | undefined;
  /** Close when the scrim is clicked (press and release both on the scrim). Default true. */
  closeOnClickOutside?: boolean | undefined;
  /** Show the `×` button in the header (mouse only; Esc for keyboard). Default true when `onClose` is set. */
  showClose?: boolean | undefined;
  /** Portal stacking order. Default 20. */
  zIndex?: number | undefined;
  /** Dialog ground (`elevated`). */
  bg?: ColorValue | undefined;
  /** Dialog edge (`borderInput`). */
  borderColor?: ColorValue | undefined;
  /** Backdrop (`scrim`, translucent). */
  scrimColor?: ColorValue | undefined;
  titleColor?: ColorValue | undefined;
  /** Default text colour of the body (`textSecondary`). */
  color?: ColorValue | undefined;
}

const WIDTHS: Record<Exclude<ModalSize, 'full'>, number> = { sm: 40, md: 56, lg: 76 };

function CloseButton({ onClose }: { onClose: () => void }): ReactNode {
  const [hovered, hoverProps] = useHover();
  return (
    <Box {...hoverProps} onClick={onClose} paddingX={1} bg={hovered ? 'hover' : undefined} flexShrink={0}>
      <Text color={hovered ? 'text' : 'textMuted'}>×</Text>
    </Box>
  );
}

/**
 * A modal dialog over a scrim. Focus is trapped inside while it is open (the
 * first focusable element gets focus) and returns to the trigger when it
 * closes. Esc and a click on the scrim call `onClose`.
 *
 * ```tsx
 * {open && (
 *   <Modal title="Delete project?" onClose={close} actions={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="danger" onClick={del}>Delete</Button></>}>
 *     <Text>This can't be undone.</Text>
 *   </Modal>
 * )}
 * ```
 */
export function Modal(props: ModalProps): ReactNode {
  const { open = true, onClose, title, description, children, actions, footerLeft, size = 'md', closeOnEsc = true, closeOnClickOutside = true } = props;
  const theme = useTheme();
  const term = useTerminalSize();
  useInput(
    (e) => {
      if (e.key === 'escape' && closeOnEsc && onClose !== undefined) {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    },
    { isActive: open },
  );
  if (!open) return null;

  const width: Dimension = props.width ?? (size === 'full' ? Math.max(10, term.columns - 4) : Math.min(WIDTHS[size], Math.max(10, term.columns - 4)));
  const closeButton = (props.showClose ?? true) && onClose !== undefined ? onClose : null;
  const hasHeader = title !== undefined || description !== undefined || closeButton !== null;
  const hasFooter = actions !== undefined || footerLeft !== undefined;

  return (
    <Portal zIndex={props.zIndex ?? Z.modal}>
      <Box
        position="absolute"
        top={0}
        left={0}
        width="100%"
        height="100%"
        bg={props.scrimColor ?? 'scrim'}
        onClick={(e) => {
          // A click on the scrim only: press and release both outside the dialog.
          if (e.target === e.currentTarget && closeOnClickOutside) onClose?.();
        }}
      />
      <Box position="absolute" top={0} left={0} width="100%" height="100%" justifyContent="center" alignItems="center" pointerEvents="none">
        <Box
          trapFocus
          flexDirection="column"
          width={width}
          maxHeight={Math.max(5, term.rows - 2)}
          {...(size === 'full' ? { height: Math.max(5, term.rows - 2) } : {})}
          overflow="hidden"
          borderStyle={theme.borderStyle}
          borderColor={props.borderColor ?? 'borderInput'}
          bg={props.bg ?? 'elevated'}
          backgroundClip="padding-box"
          color={props.color ?? 'textSecondary'}
          paddingX={2}
          paddingY={1}
          gap={1}
        >
          {hasHeader ? (
            <Box flexShrink={0} gap={1}>
              <Box flexDirection="column" flexGrow={1} flexShrink={1}>
                {title !== undefined ? (
                  typeof title === 'string' ? (
                    <Text bold color={props.titleColor ?? 'text'}>
                      {title}
                    </Text>
                  ) : (
                    title
                  )
                ) : null}
                {description !== undefined ? typeof description === 'string' ? <Text color="textMuted">{description}</Text> : description : null}
              </Box>
              {closeButton !== null ? <CloseButton onClose={closeButton} /> : null}
            </Box>
          ) : null}
          {children !== undefined && children !== null ? (
            <Box flexDirection="column" flexGrow={size === 'full' ? 1 : 0} flexShrink={1} overflow="hidden">
              {typeof children === 'string' ? <Text>{children}</Text> : children}
            </Box>
          ) : null}
          {hasFooter ? (
            <Box flexShrink={0} gap={2} alignItems="center">
              <Box flexGrow={1} gap={1}>
                {footerLeft}
              </Box>
              <Box gap={2} flexShrink={0}>
                {actions}
              </Box>
            </Box>
          ) : null}
        </Box>
      </Box>
    </Portal>
  );
}

/** Alias of `Modal`, for code that reads better as a dialog. */
export const Dialog = Modal;
export type DialogProps = ModalProps;

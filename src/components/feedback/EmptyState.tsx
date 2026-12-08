import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { Mascot, type MascotMood } from '../mascot/Mascot.js';

/** The title shown when none is given, in the library's terse system voice. */
export const EMPTY_STATE_TITLE = 'NO DATA.';

export interface EmptyStateProps {
  /** States the fact: `No documents yet`. Default `NO DATA.` (the system voice). */
  title?: string | undefined;
  /** Says the next step: `Drop images or PDFs on Import to start.` */
  description?: ReactNode | undefined;
  /** Up to a couple of buttons. */
  actions?: ReactNode | undefined;
  /** Default `left` (YBZ panels); `center` for lists and palettes. */
  align?: 'left' | 'center' | undefined;
  /** One muted line (inside lists and menus). Never shows the mascot. */
  compact?: boolean | undefined;
  /**
   * Show Bit, the mascot (small), beside the text: `true` (sad) or a mood
   * such as `sleeping`. Default false. It moves only when the app allows
   * motion.
   */
  mascot?: boolean | MascotMood | undefined;
  width?: number | `${number}%` | undefined;
  titleColor?: ColorValue | undefined;
  color?: ColorValue | undefined;
  /** Mascot case colour. Default `textMuted`. */
  mascotColor?: ColorValue | undefined;
}

/** What a list, panel or search shows when it has nothing: a title, one line of help, actions, and optionally Bit. */
export function EmptyState({
  title = EMPTY_STATE_TITLE,
  description,
  actions,
  align = 'left',
  compact = false,
  mascot = false,
  width,
  titleColor = 'text',
  color = 'textMuted',
  mascotColor = 'textMuted',
}: EmptyStateProps): ReactNode {
  const center = align === 'center';
  if (compact) {
    return (
      <Box width={width} justifyContent={center ? 'center' : 'flex-start'} paddingX={1}>
        <Text color={color}>{title}</Text>
      </Box>
    );
  }
  const text = (
    <Box flexDirection="column" alignItems={center ? 'center' : 'flex-start'} flexShrink={1} rowGap={0}>
      <Text color={titleColor} bold align={center ? 'center' : 'left'}>
        {title}
      </Text>
      {description === undefined ? null : typeof description === 'string' ? (
        <Text color={color} align={center ? 'center' : 'left'}>
          {description}
        </Text>
      ) : (
        description
      )}
      {actions !== undefined ? (
        <Box marginTop={1} columnGap={1}>
          {actions}
        </Box>
      ) : null}
    </Box>
  );
  if (mascot === false) {
    return (
      <Box flexDirection="column" width={width} alignItems={center ? 'center' : 'flex-start'} paddingY={1}>
        {text}
      </Box>
    );
  }
  const bit = <Mascot size="sm" mood={mascot === true ? 'sad' : mascot} color={mascotColor} detailColor={mascotColor} />;
  return (
    <Box
      flexDirection={center ? 'column' : 'row'}
      width={width}
      alignItems={center ? 'center' : 'flex-start'}
      columnGap={2}
      rowGap={1}
      paddingY={1}
    >
      {bit}
      {text}
    </Box>
  );
}

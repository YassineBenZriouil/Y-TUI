import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

export interface EmptyStateProps {
  /** States the fact: `No documents yet`. */
  title: string;
  /** Says the next step: `Drop images or PDFs on Import to start.` */
  description?: ReactNode | undefined;
  /** Up to a couple of buttons. */
  actions?: ReactNode | undefined;
  /** Default `left` (YBZ panels); `center` for lists and palettes. */
  align?: 'left' | 'center' | undefined;
  /** One muted line (inside lists and menus). */
  compact?: boolean | undefined;
  width?: number | `${number}%` | undefined;
  titleColor?: ColorValue | undefined;
  color?: ColorValue | undefined;
}

/** What a list, panel or search shows when it has nothing: a title, one line of help, actions. No illustration. */
export function EmptyState({ title, description, actions, align = 'left', compact = false, width, titleColor = 'text', color = 'textMuted' }: EmptyStateProps): ReactNode {
  const center = align === 'center';
  if (compact) {
    return (
      <Box width={width} justifyContent={center ? 'center' : 'flex-start'} paddingX={1}>
        <Text color={color}>{title}</Text>
      </Box>
    );
  }
  return (
    <Box flexDirection="column" width={width} alignItems={center ? 'center' : 'flex-start'} rowGap={0} paddingY={1}>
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
}

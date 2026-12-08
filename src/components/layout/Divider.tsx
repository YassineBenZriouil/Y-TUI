import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

/** Props of `<Divider>`. */
export interface DividerProps {
  /** `horizontal` (default) spans the width; `vertical` spans the height of a row. */
  orientation?: 'horizontal' | 'vertical' | undefined;
  /** Text inside the line (horizontal only). */
  label?: string | undefined;
  /** Position of the label (default `center`). */
  labelAlign?: 'left' | 'center' | 'right' | undefined;
  /** Line style (default `single`). */
  variant?: 'single' | 'double' | 'heavy' | 'dashed' | undefined;
  /** Line colour. Default `borderInput`. */
  color?: ColorValue | undefined;
  /** Label colour. Default `textMuted`. */
  labelColor?: ColorValue | undefined;
  /** Space before and after the line, in cells (rows for horizontal, columns for vertical). */
  spacing?: number | undefined;
}

/** A hairline separator, optionally with a label: `──── Or ────`. */
export function Divider({ orientation = 'horizontal', label, labelAlign = 'center', variant = 'single', color, labelColor, spacing = 0 }: DividerProps): ReactNode {
  const lineColor = color ?? 'borderInput';
  if (orientation === 'vertical') {
    return (
      <Box alignSelf="stretch" flexShrink={0} marginX={spacing} borderStyle={variant} borderColor={lineColor} borderTop={false} borderBottom={false} borderRight={false} />
    );
  }
  const line = (grow: number): ReactNode => (
    <Box flexGrow={grow} flexBasis={0} minWidth={grow > 0 ? 1 : 0} borderStyle={variant} borderColor={lineColor} borderBottom={false} borderLeft={false} borderRight={false} />
  );
  if (label === undefined || label === '') {
    return (
      <Box alignSelf="stretch" flexShrink={0} marginY={spacing}>
        {line(1)}
      </Box>
    );
  }
  return (
    <Box alignSelf="stretch" flexShrink={0} marginY={spacing} height={1}>
      {labelAlign === 'left' ? <Box width={2} flexShrink={0}>{line(1)}</Box> : line(1)}
      <Box flexShrink={0} paddingX={1}>
        <Text color={labelColor ?? 'textMuted'} wrap="truncate-end">
          {label}
        </Text>
      </Box>
      {labelAlign === 'right' ? <Box width={2} flexShrink={0}>{line(1)}</Box> : line(1)}
    </Box>
  );
}

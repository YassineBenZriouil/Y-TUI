import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

export interface KeyValueItem {
  label: string;
  value: ReactNode;
  /** The one value the reader came for: bold, primary ink. */
  highlight?: boolean | undefined;
}

export interface KeyValueProps {
  items: readonly KeyValueItem[];
  /** `row` (label left, value right) or `stacked` (label above value). Default `row`. */
  layout?: 'row' | 'stacked' | undefined;
  /** Hairline between rows. Default false. */
  dividers?: boolean | undefined;
  /** Blank rows between items. Default 0. */
  gap?: number | undefined;
  width?: number | `${number}%` | undefined;
  /** Fixed label column width (row layout). Default: auto, values right-aligned. */
  labelWidth?: number | undefined;
  labelColor?: ColorValue | undefined;
  valueColor?: ColorValue | undefined;
  highlightColor?: ColorValue | undefined;
  dividerColor?: ColorValue | undefined;
}

/** Label / value pairs (YBZ result rows): muted labels, right-aligned values. Also exported as `DescriptionList`. */
export function KeyValue({
  items,
  layout = 'row',
  dividers = false,
  gap = 0,
  width,
  labelWidth,
  labelColor = 'textMuted',
  valueColor = 'textSecondary',
  highlightColor = 'text',
  dividerColor = 'borderInput',
}: KeyValueProps): ReactNode {
  return (
    <Box flexDirection="column" width={width} rowGap={gap}>
      {items.map((item, i) => {
        const value =
          typeof item.value === 'string' || typeof item.value === 'number' ? (
            <Text color={item.highlight ? highlightColor : valueColor} bold={item.highlight} align={layout === 'row' && labelWidth === undefined ? 'right' : 'left'}>
              {item.value}
            </Text>
          ) : (
            item.value
          );
        return (
          <Box key={`${item.label}-${i}`} flexDirection="column" flexShrink={0}>
            {dividers && i > 0 ? (
              <Box height={1} borderStyle="single" borderColor={dividerColor} borderBottom={false} borderLeft={false} borderRight={false} />
            ) : null}
            {layout === 'stacked' ? (
              <Box flexDirection="column">
                <Text color={labelColor}>{item.label}</Text>
                {value}
              </Box>
            ) : (
              <Box columnGap={2}>
                <Box width={labelWidth} flexShrink={labelWidth === undefined ? 1 : 0}>
                  <Text color={item.highlight ? 'textSecondary' : labelColor} bold={item.highlight} wrap="truncate">
                    {item.label}
                  </Text>
                </Box>
                <Box flexGrow={1} flexShrink={1} justifyContent={labelWidth === undefined ? 'flex-end' : 'flex-start'}>
                  {value}
                </Box>
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

/** Alias of `KeyValue`. */
export const DescriptionList = KeyValue;
export type DescriptionListProps = KeyValueProps;

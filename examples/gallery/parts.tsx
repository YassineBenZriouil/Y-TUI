import type { ReactNode } from 'react';
import { Box, Card, Grid, Text, type Dimension } from '../../src/index.js';

/** A titled card that never shrinks below its content, so the section scrolls instead. */
export function Panel({
  title,
  note,
  children,
  flexGrow,
  width,
  gap = 1,
}: {
  title: string;
  note?: ReactNode;
  children?: ReactNode;
  flexGrow?: number;
  width?: Dimension;
  gap?: number;
}): ReactNode {
  return (
    <Card
      eyebrow={title.toUpperCase()}
      headerRight={note !== undefined ? <Text color="textGhost">{note}</Text> : undefined}
      flexGrow={flexGrow ?? 1}
      flexShrink={0}
      width={width}
      gap={1}
      paddingY={0}
    >
      <Box flexDirection="column" rowGap={gap} flexGrow={1}>
        {children}
      </Box>
    </Card>
  );
}

/** Panels side by side that wrap onto new rows when the pane gets narrow. */
export function PanelGrid({ children, minItemWidth = 36 }: { children: ReactNode; minItemWidth?: number }): ReactNode {
  return (
    <Grid minItemWidth={minItemWidth} gap={1} flexShrink={0}>
      {children}
    </Grid>
  );
}

/** A small muted label above a group of specimens. */
export function Group({ label, children, gap = 0 }: { label: string; children: ReactNode; gap?: number }): ReactNode {
  return (
    <Box flexDirection="column" rowGap={gap} flexShrink={0}>
      <Text color="textGhost" bold>
        {label}
      </Text>
      {children}
    </Box>
  );
}

import type { ReactNode } from 'react';
import { Box, Caption, Center, Divider, Grid, HStack, Label, ScrollView, Text, VStack } from '../../../src/index.js';
import { Panel, PanelGrid } from '../parts.js';

const LOG = Array.from(
  { length: 40 },
  (_, i) => `${String(i + 1).padStart(2, '0')}  ${['resolve', 'compile', 'bundle', 'minify', 'upload'][i % 5] ?? ''} · ${(i * 37) % 900}ms`,
);

function Tile({ title, value, note }: { title: string; value: string; note: string }): ReactNode {
  return (
    <VStack bg="recessed" paddingX={2} flexGrow={1}>
      <Label letterSpacing={0}>{title}</Label>
      <Text bold>{value}</Text>
      <Caption>{note}</Caption>
    </VStack>
  );
}

function Cell({ children }: { children: ReactNode }): ReactNode {
  return (
    <Box bg="active" paddingX={1} flexGrow={1}>
      <Text color="textSecondary" wrap="truncate">
        {children}
      </Text>
    </Box>
  );
}

export function Layout(): ReactNode {
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <Panel title="Responsive grid" note="minItemWidth={18} · resize the terminal">
        <Grid minItemWidth={18} gap={1}>
          <Tile title="Requests" value="12,480" note="last 24 hours" />
          <Tile title="Latency" value="84 ms" note="p95" />
          <Tile title="Errors" value="0.02%" note="below budget" />
          <Tile title="Uptime" value="99.98%" note="30 days" />
        </Grid>
        <Divider label="columns={['1fr', '2fr', 12]}" color="borderInput" labelColor="textGhost" />
        <Grid columns={['1fr', '2fr', 12]} columnGap={1}>
          <Cell>1fr</Cell>
          <Cell>2fr</Cell>
          <Cell>12 cells</Cell>
        </Grid>
      </Panel>
      <PanelGrid minItemWidth={34}>
        <Panel title="Scroll view" note="wheel · ↑↓ PgUp PgDn">
          <ScrollView height={8} borderStyle="rounded" borderColor="borderInput" paddingX={1}>
            {LOG.map((l) => (
              <Text key={l} color="textSecondary">
                {l}
              </Text>
            ))}
          </ScrollView>
        </Panel>
        <Panel title="Stacks and dividers">
          <HStack gap={1} height={3}>
            <Center flexGrow={1} bg="recessed">
              <Text bold>Center</Text>
            </Center>
            <Divider orientation="vertical" />
            <VStack flexGrow={1} justify="between">
              <Text color="textMuted">VStack</Text>
              <Text color="textMuted">justify</Text>
              <Text color="textMuted">between</Text>
            </VStack>
          </HStack>
          <Divider label="single" labelAlign="left" />
          <Divider variant="double" label="double" labelAlign="center" />
          <Divider variant="dashed" label="dashed" labelAlign="right" />
        </Panel>
      </PanelGrid>
    </Box>
  );
}

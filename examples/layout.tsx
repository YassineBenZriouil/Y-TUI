import type { ReactNode } from 'react';
import { Box, Caption, Center, Container, Divider, Grid, HStack, Heading, Label, ScrollView, Text, VStack, useApp, useInput } from '../src/index.js';

function Tile({ title, value, note }: { title: string; value: string; note: string }): ReactNode {
  return (
    <VStack bg="card" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={2} flexGrow={1}>
      <Label>{title}</Label>
      <Text bold>{value}</Text>
      <Caption>{note}</Caption>
    </VStack>
  );
}

const LOG = Array.from({ length: 40 }, (_, i) => `${String(i + 1).padStart(2, '0')}  build step ${['resolve', 'compile', 'bundle', 'minify', 'upload'][i % 5] ?? ''} finished in ${(i * 37) % 900}ms`);

/** Layout specimen: stacks, a responsive grid, dividers and a scroll view inside a centred container. */
export default function Layout(): ReactNode {
  const { exit } = useApp();
  useInput((e) => {
    if (e.key === 'q') exit();
  });
  return (
    <Container maxWidth={96} paddingY={1}>
      <VStack gap={1} flexGrow={1}>
        <HStack justify="between" align="end">
          <Heading size="xl">Layout</Heading>
          <Caption>Tab to the log, then ↑ ↓ PgUp PgDn · q quits</Caption>
        </HStack>
        <Grid minItemWidth={20} gap={1}>
          <Tile title="Requests" value="12,480" note="last 24 hours" />
          <Tile title="Latency" value="84 ms" note="p95" />
          <Tile title="Errors" value="0.02%" note="below budget" />
          <Tile title="Uptime" value="99.98%" note="30 days" />
        </Grid>
        <Divider label="Template ['1fr', '2fr', 16]" />
        <Grid columns={['1fr', '2fr', 16]} columnGap={1}>
          <Box bg="hover" paddingX={1}><Text>1fr</Text></Box>
          <Box bg="hover" paddingX={1}><Text>2fr</Text></Box>
          <Box bg="hover" paddingX={1}><Text>16 cells</Text></Box>
        </Grid>
        <HStack gap={1} height={12}>
          <VStack flexGrow={1} flexBasis={0}>
            <Label>Build log</Label>
            <ScrollView flexGrow={1} borderStyle="rounded" borderColor="borderInput" paddingX={1} autoFocus>
              {LOG.map((l) => (
                <Text key={l} color="textSecondary">{l}</Text>
              ))}
            </ScrollView>
          </VStack>
          <Divider orientation="vertical" />
          <Center width={28} bg="card">
            <Text bold>Centered</Text>
            <Caption>both axes</Caption>
          </Center>
        </HStack>
        <Divider />
      </VStack>
    </Container>
  );
}

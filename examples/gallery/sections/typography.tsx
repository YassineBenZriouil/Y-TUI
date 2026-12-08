import type { ReactNode } from 'react';
import { Box, Caption, Code, Heading, HStack, Kbd, Label, Link, Paragraph, Text } from '../../../src/index.js';
import { openSite, SITE, SITE_URL } from '../shell.js';
import { Group, Panel, PanelGrid } from '../parts.js';
import { useGallery } from '../context.js';

export function Typography(): ReactNode {
  const { narrow } = useGallery();
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <Panel title="Big text" note="block · slim · shade">
        <Heading size={narrow ? 'xl' : '2xl'}>Big type</Heading>
        <Box columnGap={4} flexWrap="wrap">
          <Heading size="xl">block</Heading>
          <Heading size="xl" font="slim">
            slim
          </Heading>
          <Heading size="xl" font="shade">
            shade
          </Heading>
        </Box>
      </Panel>
      <PanelGrid minItemWidth={34}>
        <Panel title="Headings">
          <Heading size="lg">Large heading</Heading>
          <Heading size="md">Medium heading</Heading>
          <Heading size="sm">Small heading</Heading>
          <Label>Micro label</Label>
        </Panel>
        <Panel title="Body">
          <Paragraph>Paragraph text wraps to the width of its box, like a web page.</Paragraph>
          <Paragraph color="textSecondary">Secondary copy for values and longer notes.</Paragraph>
          <Caption>Caption: metadata, hints and timestamps.</Caption>
        </Panel>
      </PanelGrid>
      <PanelGrid minItemWidth={34}>
        <Panel title="Inline styles">
          <Box columnGap={2} flexWrap="wrap">
            <Text bold>bold</Text>
            <Text italic>italic</Text>
            <Text underline>underline</Text>
            <Text dim>dim</Text>
            <Text strikethrough>strike</Text>
            <Text inverse> inverse </Text>
          </Box>
          <Text>
            Nested <Text bold>spans</Text> inherit and <Text color="textMuted">override</Text> styles.
          </Text>
        </Panel>
        <Panel title="Code, keys and links">
          <Text>
            Run <Code>npm test</Code> before you push.
          </Text>
          <Text>
            <Kbd keys={['Ctrl', 'K']} /> <Text color="textMuted">search</Text>
            {'  '}
            <Kbd>esc</Kbd> <Text color="textMuted">close</Text>
          </Text>
          <Group label="LINK">
            <HStack gap={1}>
              <Text color="textMuted">Made by</Text>
              <Link onClick={openSite} href={SITE_URL}>
                {SITE}
              </Link>
            </HStack>
          </Group>
        </Panel>
      </PanelGrid>
    </Box>
  );
}

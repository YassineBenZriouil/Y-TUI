import type { ReactNode } from 'react';
import { Box, BigText, Caption, Code, Heading, Kbd, Label, Link, Paragraph, Text, useApp, useInput } from '../src/index.js';

/** Typography specimen: big block headings, text sizes and inline text styles. */
export default function Typography(): ReactNode {
  const { exit } = useApp();
  useInput((e) => {
    if (e.key === 'q') exit();
  });
  return (
    <Box flexDirection="column" paddingX={2} paddingY={1} gap={1}>
      <Heading size="3xl">Y-TUI</Heading>
      <Heading size="2xl">Big text, 2xl</Heading>
      <Box gap={4}>
        <Heading size="xl">xl block</Heading>
        <Heading size="xl" font="slim">xl slim</Heading>
        <Heading size="xl" font="shade">shade</Heading>
      </Box>
      <Box gap={4} alignItems="flex-end">
        <Heading size="lg">Large heading</Heading>
        <Heading size="md">Medium heading</Heading>
        <Heading size="sm">Small heading</Heading>
      </Box>
      <Box flexDirection="column">
        <Label>Paragraph</Label>
        <Paragraph>
          Body copy wraps across lines. Inline <Code>npm i @ybz/y-tui</Code> code and keys like <Kbd keys={['Ctrl', 'K']} /> sit inside the text.
        </Paragraph>
        <Caption>Caption: metadata and helper text in the muted tier.</Caption>
      </Box>
      <Box gap={2}>
        <Text color="textMuted">Links:</Text>
        <Link autoFocus onClick={() => { exit(); }}>Quit the demo</Link>
        <Link>Read the docs</Link>
        <Link disabled>Disabled</Link>
      </Box>
      <BigText size="xl" font="slim" color="textGhost">{'0123456789 .,!?:;-_+=/\'"()&%#@*'}</BigText>
    </Box>
  );
}

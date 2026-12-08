import { useState, type ReactNode } from 'react';
import { Box, Button, Code, Paragraph, ProgressBar, Sparkline, Stat, Switch, Text } from '../../../src/index.js';
import { useGallery } from '../context.js';
import { Panel, PanelGrid } from '../parts.js';

const SNIPPET = `$ npm install @ybz/y-tui react

import { render, Card, Button }
  from '@ybz/y-tui';

render(
  <Card title="Hello">
    <Button variant="primary">
      Save
    </Button>
  </Card>,
);`;

const clicksTrend = [2, 3, 3, 5, 4, 6, 7, 6, 8, 9, 8, 10, 12, 11, 13];

export function Overview(): ReactNode {
  const { react } = useGallery();
  const [count, setCount] = useState(3);
  const [live, setLive] = useState(true);
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <Paragraph color="textSecondary">
        Y-TUI is React for the terminal: flexbox layout, mouse and keyboard, focus, portals and themes. Everything on this
        page is live. Click it, Tab through it, type into it.
      </Paragraph>
      <PanelGrid minItemWidth={18}>
        <Panel title="Components">
          <Text bold>40+ ready</Text>
          <Text color="textMuted">in 6 groups</Text>
        </Panel>
        <Panel title="Colour">
          <Text bold>Truecolor</Text>
          <Text color="textMuted">256 and 16 fallback</Text>
        </Panel>
        <Panel title="Input">
          <Text bold>Mouse + keys</Text>
          <Text color="textMuted">click, hover, wheel</Text>
        </Panel>
        <Panel title="Testing">
          <Text bold>Headless</Text>
          <Text color="textMuted">frames, cells, SVG</Text>
        </Panel>
      </PanelGrid>
      <PanelGrid minItemWidth={40}>
        <Panel title="Install" note="npm">
          <Code variant="block">{SNIPPET}</Code>
        </Panel>
        <Panel title="Try it" note="click or Tab + Enter">
          <Box columnGap={2} alignItems="center">
            <Button
              variant="primary"
              onClick={() => {
                const next = count + 1;
                setCount(next);
                react('happy', next === 20 ? 'GOAL REACHED. 20 CLICKS.' : `OK. CLICKS = ${next}`);
              }}
            >
              Click me
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setCount(0);
              }}
            >
              Reset
            </Button>
          </Box>
          <Stat label="Clicks" value={count} trend={live ? [...clicksTrend, count] : undefined} />
          <ProgressBar label="Toward 20" value={Math.min(count, 20)} max={20} showValue="fraction" />
          <Box columnGap={2} alignItems="center">
            <Switch label="Show trend" checked={live} onChange={setLive} />
            <Sparkline data={clicksTrend} width={15} />
          </Box>
        </Panel>
      </PanelGrid>
    </Box>
  );
}

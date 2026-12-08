import type { ReactNode } from 'react';
import {
  BigText,
  Box,
  Button,
  Card,
  Code,
  Grid,
  ProgressBar,
  SegmentedControl,
  Sparkline,
  Switch,
  Text,
  ThemeProvider,
  useTheme,
  type ThemeColorToken,
} from '../../../src/index.js';
import { useGallery } from '../context.js';
import { Panel, PanelGrid } from '../parts.js';
import { DUSK_GRADIENT, dusk, THEME_IDS, THEME_LABELS, type ThemeId } from '../themes.js';

const SWATCHES: readonly ThemeColorToken[] = [
  'bg',
  'surface',
  'card',
  'recessed',
  'border',
  'borderInput',
  'hover',
  'active',
  'text',
  'textSecondary',
  'textMuted',
  'textGhost',
  'primary',
  'primaryText',
  'focusRing',
  'danger',
];

const SNIPPET = `import { createTheme, ybzDark, ThemeProvider } from '@ybz/y-tui';

const dusk = createTheme(ybzDark, {
  colors: { bg: '#0d1024', card: '#161a38', text: '#eef0ff',
            primary: '#ffb86b', focusRing: '#7ee0d2' },
});

render(<ThemeProvider theme={dusk}><App /></ThemeProvider>);`;

function Swatches(): ReactNode {
  const theme = useTheme();
  return (
    <Grid minItemWidth={26} columnGap={2}>
      {SWATCHES.map((token) => (
        <Box key={token} columnGap={1}>
          <Text>
            <Text color="borderInput">▕</Text>
            <Text color={token}>██</Text>
            <Text color="borderInput">▏</Text>
          </Text>
          <Box flexGrow={1} flexShrink={1} overflow="hidden">
            <Text color="textSecondary" wrap="truncate">
              {token}
            </Text>
          </Box>
          <Text color="textGhost">{theme.colors[token].startsWith('#') ? theme.colors[token] : 'rgba'}</Text>
        </Box>
      ))}
    </Grid>
  );
}

/** A small app rendered in the custom theme, whatever theme the gallery uses. */
function DuskPreview(): ReactNode {
  return (
    <ThemeProvider theme={dusk}>
      <Box flexDirection="column" bg="bg" paddingX={2} paddingY={1} rowGap={1} flexShrink={0}>
        <Box columnGap={3} alignItems="center">
          <BigText size="xl" gradient={DUSK_GRADIENT} flexShrink={0}>
            Dusk
          </BigText>
          <Box flexDirection="column">
            <Text bold>createTheme(ybzDark, …)</Text>
            <Text color="textMuted">Every component follows the tokens.</Text>
          </Box>
        </Box>
        <Card title="Weekly report" subtitle="7 files · synced" headerRight={<Sparkline data={[3, 5, 4, 7, 6, 9, 8, 11]} color="focusRing" />}>
          <ProgressBar label="Uploading" value={72} />
          <Box columnGap={2} alignItems="center" flexWrap="wrap">
            <Button variant="primary">Publish</Button>
            <Button>Preview</Button>
            <Switch label="Notify team" defaultChecked />
          </Box>
        </Card>
      </Box>
    </ThemeProvider>
  );
}

export function ThemeSection(): ReactNode {
  const { themeId, setThemeId } = useGallery();
  const theme = useTheme();
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <Panel title="Active theme" note="t cycles themes">
        <Box columnGap={2} alignItems="center" flexWrap="wrap">
          <SegmentedControl<ThemeId>
            options={THEME_IDS.map((id) => ({ value: id, label: THEME_LABELS[id] }))}
            value={themeId}
            onChange={setThemeId}
          />
          <Text color="textMuted">
            {theme.name} · {theme.mode}
          </Text>
        </Box>
        <Swatches />
      </Panel>
      <PanelGrid minItemWidth={100}>
        <Panel title="Custom theme">
          <Code variant="block">{SNIPPET}</Code>
          <Text color="textMuted">Or override any colour on one component: every painted colour is a prop.</Text>
        </Panel>
        <Panel title="Preview" note="ThemeProvider nests">
          <DuskPreview />
        </Panel>
      </PanelGrid>
    </Box>
  );
}

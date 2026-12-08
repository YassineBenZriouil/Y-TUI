import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Code,
  Cursor,
  Marquee,
  Mascot,
  Text,
  ThemeProvider,
  Typewriter,
  phosphorAmber,
  phosphorGreen,
  useReducedMotion,
  type MascotMood,
  type Theme,
} from '../../../src/index.js';
import { useGallery } from '../context.js';
import { Group, Panel, PanelGrid } from '../parts.js';
import type { ThemeId } from '../themes.js';

const REPLIES = ['> RUN DIAGNOSTICS', 'ALL SYSTEMS NOMINAL. 0 ERRORS.', '> LIST RETRO', 'TYPEWRITER  CURSOR  MARQUEE  BOOT', 'READY.'];

/** Each reply starts typing when the previous one is done. */
function Console(): ReactNode {
  const [shown, setShown] = useState(1);
  return (
    <Box flexDirection="column" flexShrink={0}>
      {REPLIES.slice(0, shown).map((line, i) => (
        <Typewriter
          key={line}
          text={line}
          speed={28}
          delay={i === 0 ? 0 : 200}
          color={line.startsWith('>') ? 'text' : 'textSecondary'}
          cursor={i === REPLIES.length - 1 ? true : 'typing'}
          onDone={() => {
            setShown((n) => Math.min(REPLIES.length, Math.max(n, i + 2)));
          }}
        />
      ))}
    </Box>
  );
}

const MOODS: readonly { mood: MascotMood; say: string }[] = [
  { mood: 'idle', say: 'READY.' },
  { mood: 'thinking', say: '> THINKING…' },
  { mood: 'loading', say: '> LOADING MODULES…' },
  { mood: 'happy', say: 'OK. ALL TESTS PASSED.' },
  { mood: 'sad', say: 'ERR 404: NOTHING HERE YET' },
  { mood: 'sleeping', say: 'IDLE. PRESS ANY KEY.' },
  { mood: 'surprised', say: '?! UNEXPECTED INPUT' },
  { mood: 'wink', say: 'SAVED. NICE ONE.' },
];

function Moods(): ReactNode {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const current = MOODS[index] ?? MOODS[0];
  if (current === undefined) return null;
  const cycle = (step: number): void => {
    setIndex((i) => (i + step + MOODS.length) % MOODS.length);
  };
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <Box minHeight={6} alignItems="center" flexShrink={0}>
        <Mascot
          mood={current.mood}
          size="md"
          animated={!reduced}
          say={current.say}
          bubbleWidth={26}
          onClick={() => {
            cycle(1);
          }}
        />
      </Box>
      <Box columnGap={2} rowGap={1} flexWrap="wrap" flexShrink={0}>
        {MOODS.map(({ mood }, i) => (
          <Box
            key={mood}
            flexDirection="column"
            alignItems="center"
            onClick={() => {
              setIndex(i);
            }}
          >
            <Mascot mood={mood} size="sm" animated={false} screen="card" />
            <Text color={i === index ? 'text' : 'textGhost'} bold={i === index}>
              {mood}
            </Text>
          </Box>
        ))}
      </Box>
      <Box columnGap={2} flexShrink={0}>
        <Button
          size="sm"
          onClick={() => {
            cycle(-1);
          }}
        >
          ← Mood
        </Button>
        <Button
          size="sm"
          onClick={() => {
            cycle(1);
          }}
        >
          Mood →
        </Button>
      </Box>
    </Box>
  );
}

function PhosphorPreview({ theme, id, label }: { theme: Theme; id: ThemeId; label: string }): ReactNode {
  const { themeId, setThemeId } = useGallery();
  return (
    <ThemeProvider theme={theme}>
      <Box
        flexDirection="column"
        flexGrow={1}
        flexBasis={0}
        bg="bg"
        color="text"
        backgroundClip="padding-box"
        borderStyle="rounded"
        borderColor="borderInput"
        paddingX={2}
        rowGap={1}
      >
        <Box columnGap={2} alignItems="center">
          <Mascot mood="happy" size="sm" animated={false} />
          <Box flexDirection="column">
            <Text bold>{label.toUpperCase()}</Text>
            <Text color="textMuted">{theme.name}</Text>
            <Text>
              READY.
              <Cursor blink={false} />
            </Text>
          </Box>
        </Box>
        <Button
          size="sm"
          variant={themeId === id ? 'primary' : 'secondary'}
          onClick={() => {
            setThemeId(id);
          }}
        >
          {themeId === id ? 'In use' : `Use ${label}`}
        </Button>
      </Box>
    </ThemeProvider>
  );
}

const BOOT_SNIPPET = `<BootSequence lines={['CORE', 'NET']}>
  <App />
</BootSequence>`;

export function Retro(): ReactNode {
  const { contentWidth, replayBoot } = useGallery();
  const [run, setRun] = useState(0);
  const marqueeWidth = Math.max(10, Math.min(contentWidth - 8, 72));
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <PanelGrid minItemWidth={40}>
        <Panel title="Typewriter" note="app clock">
          <Console key={run} />
          <Box flexShrink={0}>
            <Button
              size="sm"
              onClick={() => {
                setRun((n) => n + 1);
              }}
            >
              Retype
            </Button>
          </Box>
        </Panel>
        <Panel title="Cursor" note="530 ms blink">
          <Box columnGap={3} flexWrap="wrap">
            <Group label="block">
              <Text>
                {'> '}
                <Cursor />
              </Text>
            </Group>
            <Group label="bar">
              <Text>
                {'> '}
                <Cursor shape="bar" />
              </Text>
            </Group>
            <Group label="underline">
              <Text>
                {'> '}
                <Cursor shape="underline" />
              </Text>
            </Group>
            <Group label="steady">
              <Text>
                {'> '}
                <Cursor blink={false} />
              </Text>
            </Group>
          </Box>
          <Text color="textMuted">Steady under reduced motion (NO_MOTION=1).</Text>
        </Panel>
      </PanelGrid>
      <Panel title="Marquee" note="scrolls when it does not fit">
        <Box bg="surface" paddingX={1} flexShrink={0} alignSelf="flex-start">
          <Marquee
            text="READY.  Y-TUI SYSTEM v0.1.0  ·  64K OK  ·  ALL MODULES LOADED  ·  PRESS T FOR A PHOSPHOR THEME"
            width={marqueeWidth}
            color="textSecondary"
          />
        </Box>
      </Panel>
      <PanelGrid minItemWidth={44}>
        <Panel title="Bit" note="click to cycle moods">
          <Moods />
        </Panel>
        <Panel title="BootSequence" note="any key skips">
          <Code variant="block">{BOOT_SNIPPET}</Code>
          <Text color="textMuted">Power-on log, then your app. Reduced motion skips it.</Text>
          <Box flexShrink={0}>
            <Button variant="primary" size="sm" onClick={replayBoot}>
              Replay boot
            </Button>
          </Box>
        </Panel>
      </PanelGrid>
      <Panel title="Phosphor themes" note="opt-in, colour by choice">
        <Box columnGap={2} flexWrap="wrap">
          <PhosphorPreview theme={phosphorAmber} id="amber" label="Amber" />
          <PhosphorPreview theme={phosphorGreen} id="green" label="Green" />
        </Box>
      </Panel>
    </Box>
  );
}

import { useState, type ReactNode } from 'react';
import { BootSequence, Box, Cursor, Marquee, Text, Typewriter, useApp, useInput } from '../src/index.js';

function Panel({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <Box flexDirection="column" bg="card" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={2} rowGap={1} flexGrow={1} flexBasis={0}>
      <Text color="textMuted" bold>
        {title}
      </Text>
      {children}
    </Box>
  );
}

const REPLIES = [
  '> RUN DIAGNOSTICS',
  'ALL SYSTEMS NOMINAL. 0 ERRORS.',
  '> LIST',
  'TYPEWRITER  CURSOR  BOOTSEQUENCE  MARQUEE',
  'ERR 404: NOTHING HERE YET',
];

function Console(): ReactNode {
  // Each reply starts typing when the previous one is done.
  const [shown, setShown] = useState(1);
  return (
    <Box flexDirection="column">
      {REPLIES.slice(0, shown).map((line, i) => (
        <Typewriter
          key={line}
          text={line}
          speed={28}
          delay={i === 0 ? 0 : 250}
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

function Desk(): ReactNode {
  return (
    <Box flexDirection="column" padding={1} rowGap={1} flexGrow={1}>
      <Box columnGap={1}>
        <Text bold>Y-TUI</Text>
        <Text color="textMuted">RETRO</Text>
      </Box>
      <Box columnGap={2} flexGrow={1}>
        <Panel title="CONSOLE">
          <Console />
        </Panel>
        <Box flexDirection="column" rowGap={1} width={26}>
          <Panel title="CURSORS">
            <Box columnGap={3}>
              <Box columnGap={1}>
                <Text color="textMuted">block</Text>
                <Cursor />
              </Box>
              <Box columnGap={1}>
                <Text color="textMuted">bar</Text>
                <Cursor shape="bar" />
              </Box>
            </Box>
            <Box columnGap={1}>
              <Text color="textMuted">underline</Text>
              <Cursor shape="underline" />
            </Box>
          </Panel>
          <Panel title="STATUS">
            <Text>
              <Text color="textMuted">MEM </Text>65536K
            </Text>
            <Text>
              <Text color="textMuted">I/O </Text>OK
            </Text>
          </Panel>
        </Box>
      </Box>
      <Box bg="surface" paddingX={1}>
        <Marquee text="READY.  Q TO QUIT.  NO_MOTION=1 HOLDS EVERYTHING STILL.  Y-TUI SYSTEM v0.1.0" width={74} color="textSecondary" />
      </Box>
    </Box>
  );
}

/** Retro: a boot sequence (any key or click skips it), then typewriter replies, cursors and a ticker. */
export default function RetroExample(): ReactNode {
  const { exit } = useApp();
  const [booted, setBooted] = useState(false);
  useInput(
    (e) => {
      if (e.key === 'q' || e.key === 'escape') exit();
    },
    { isActive: booted },
  );
  return (
    <Box flexDirection="column" flexGrow={1}>
      <BootSequence
        onDone={() => {
          setBooted(true);
        }}
      >
        <Desk />
      </BootSequence>
      {booted ? null : (
        <Box position="absolute" bottom={0} right={1}>
          <Text color="textGhost">ANY KEY TO SKIP</Text>
        </Box>
      )}
    </Box>
  );
}

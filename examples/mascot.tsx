import { useState, type ReactNode } from 'react';
import {
  Box,
  Mascot,
  Text,
  ThemeProvider,
  phosphorAmber,
  phosphorGreen,
  useApp,
  useInput,
  ybzDark,
  type MascotMood,
  type MascotSize,
  type Theme,
} from '../src/index.js';

const MOODS: { mood: MascotMood; say: string }[] = [
  { mood: 'idle', say: 'READY.' },
  { mood: 'thinking', say: '> THINKING…' },
  { mood: 'loading', say: '> LOADING MODULES…' },
  { mood: 'happy', say: 'OK. ALL TESTS PASSED.' },
  { mood: 'sad', say: 'ERR 404: NOTHING HERE YET' },
  { mood: 'sleeping', say: 'IDLE. PRESS ANY KEY.' },
  { mood: 'surprised', say: '?! UNEXPECTED INPUT' },
  { mood: 'wink', say: 'SAVED. NICE ONE.' },
];
const SIZES: MascotSize[] = ['lg', 'md', 'sm'];
const THEMES: Theme[] = [ybzDark, phosphorAmber, phosphorGreen];

/** Bit, the Y-TUI mascot: every mood and size, plus the opt-in phosphor themes. */
export default function MascotExample(): ReactNode {
  const { exit } = useApp();
  const [index, setIndex] = useState(0);
  const [sizeIndex, setSizeIndex] = useState(0);
  const [themeIndex, setThemeIndex] = useState(0);
  const [animated, setAnimated] = useState(true);
  const [pokes, setPokes] = useState(0);
  useInput((e) => {
    if (e.ctrl || e.meta) return;
    if (e.key === 'q') exit();
    else if (e.key === 'right' || e.key === 'l') setIndex((i) => (i + 1) % MOODS.length);
    else if (e.key === 'left' || e.key === 'h') setIndex((i) => (i + MOODS.length - 1) % MOODS.length);
    else if (e.key === 's') setSizeIndex((i) => (i + 1) % SIZES.length);
    else if (e.key === 't') setThemeIndex((i) => (i + 1) % THEMES.length);
    else if (e.key === 'a') setAnimated((a) => !a);
  });
  const current = MOODS[index] ?? MOODS[0];
  const theme = THEMES[themeIndex] ?? ybzDark;
  if (current === undefined) return null;
  const size = SIZES[sizeIndex] ?? 'lg';
  return (
    <ThemeProvider theme={theme}>
      <Box flexDirection="column" bg="bg" color="text" width="100%" height="100%" paddingX={2} paddingY={1} rowGap={1}>
        <Box columnGap={2}>
          <Text bold>BIT</Text>
          <Text color="textMuted">{`MOOD ${current.mood.toUpperCase()} · SIZE ${size.toUpperCase()} · THEME ${theme.name.toUpperCase()} · MOTION ${animated ? 'ON' : 'OFF'} · POKES ${pokes}`}</Text>
        </Box>
        <Box minHeight={9} alignItems="center">
          <Mascot
            key={current.mood}
            mood={current.mood}
            size={size}
            animated={animated}
            say={current.say}
            onClick={() => {
              setPokes((p) => p + 1);
            }}
          />
        </Box>
        <Box flexDirection="column" bg="card" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={2} paddingY={1}>
          <Box columnGap={2} rowGap={1} flexWrap="wrap">
            {MOODS.map(({ mood }, i) => (
              <Box key={mood} flexDirection="column" alignItems="center" onClick={() => { setIndex(i); }}>
                <Mascot mood={mood} size="sm" animated={animated} screen="card" />
                <Text color={i === index ? 'text' : 'textGhost'} bold={i === index}>{mood}</Text>
              </Box>
            ))}
          </Box>
        </Box>
        <Text color="textGhost">← → mood · s size · t theme · a motion · click Bit to poke · q quits</Text>
      </Box>
    </ThemeProvider>
  );
}

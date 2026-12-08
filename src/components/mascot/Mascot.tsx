import { useState, type ReactNode } from 'react';
import { graphemes, stringWidth } from '../../core/width.js';
import { wrapText } from '../../core/text-layout.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useReducedMotion, useTimeout } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';
import { composeFace, encode, RIGS, type Face, type MascotSize } from './art.js';
import { useTicker, useTyped } from './useTicker.js';

export type { MascotSize } from './art.js';

/** What Bit is feeling. `thinking` scans its eyes, `loading` runs a bar across its screen. */
export type MascotMood = 'idle' | 'thinking' | 'loading' | 'happy' | 'sad' | 'sleeping' | 'surprised' | 'wink';

export interface MascotProps {
  /** Default `idle` (blinks now and then). */
  mood?: MascotMood | undefined;
  /** `sm` is 4 rows, `md` 6 rows, `lg` 9 rows. Default `md`. */
  size?: MascotSize | undefined;
  /**
   * Run the idle blink, eye scan, loading bar, drifting `zZ`, typed speech and
   * cursor blink. Default `true`. With `false`, or under reduced motion (the
   * app's `reducedMotion` option), Bit is drawn as a single still frame and
   * speech appears at once.
   */
  animated?: boolean | undefined;
  /** The monitor case. Default `text`. */
  color?: ColorValue | undefined;
  /** The screen behind the face. Default `bg`. */
  screen?: ColorValue | undefined;
  /** Eyes and mouth. Default: `color`. */
  faceColor?: ColorValue | undefined;
  /** Power LED and the sleeping `zZ`. Default `textMuted`. */
  detailColor?: ColorValue | undefined;
  /** A line for the speech bubble, in a terse system voice (`READY.`, `ERR 404: NOTHING HERE YET`). */
  say?: string | undefined;
  /** Type the speech out one character at a time (only when `animated`). Default `true`. */
  typing?: boolean | undefined;
  /** Milliseconds per typed character. Default 35. */
  typeSpeed?: number | undefined;
  /** Show a block cursor after the speech. It blinks when `animated`. Default `true`. */
  cursor?: boolean | undefined;
  /** Wrap width of the speech, in columns. Default 28. */
  bubbleWidth?: number | undefined;
  /** Speech text colour. Default `text`. */
  bubbleColor?: ColorValue | undefined;
  /** Bubble outline colour. Default `textMuted`. */
  bubbleBorderColor?: ColorValue | undefined;
  /** Clicking pokes Bit: a short startled reaction, then this callback. */
  onClick?: (() => void) | undefined;
}

/** Base tick of the face animation, in ms. */
const TICK = 150;

type Reaction = 'startled' | 'pleased' | null;

function faceFor(mood: MascotMood, tick: number, animated: boolean): Face {
  switch (mood) {
    case 'idle':
      return { l: animated && tick % 26 === 25 ? 'blink' : 'open', r: animated && tick % 26 === 25 ? 'blink' : 'open', mouth: 'idle' };
    case 'thinking': {
      const seq = ['lookL', 'lookL', 'open', 'lookR', 'lookR', 'open'] as const;
      const eye = animated ? seq[Math.floor(tick / 4) % seq.length] ?? 'open' : 'lookR';
      return { l: eye, r: eye, mouth: 'flat' };
    }
    case 'loading':
      return { l: 'down', r: 'down', mouth: 'bar', bar: animated ? tick : 2 };
    case 'happy':
      return { l: 'happy', r: 'happy', mouth: 'grin' };
    case 'sad':
      return { l: 'sad', r: 'sad', mouth: 'frown' };
    case 'sleeping':
      return { l: 'sleep', r: 'sleep', mouth: 'sleep' };
    case 'surprised':
      return { l: 'wide', r: 'wide', mouth: 'o' };
    case 'wink':
      return { l: 'open', r: 'blink', mouth: 'smile' };
  }
}

/** Phase that shows all three marks (used for the still frame). */
const STILL_SLEEP_PHASE = 2;

const MOVING: ReadonlySet<MascotMood> = new Set(['idle', 'thinking', 'loading', 'sleeping']);

/** The drifting `zZ` beside a sleeping Bit, as text lines (bottom to top it rises). */
function sleepLines(rows: number, phase: number): string[] {
  const marks = ['z', 'z', 'Z'];
  const shown = (phase + 1) % (marks.length + 1);
  const lines: string[] = [];
  for (let i = 0; i < Math.min(rows, marks.length); i += 1) {
    const level = marks.length - 1 - i; // 0 is the lowest mark
    lines.push(level < shown ? ' '.repeat(level) + (marks[level] ?? 'z') : '');
  }
  return lines;
}

function Bubble({ text, width, typing, speed, cursor, animated, color, borderColor }: {
  text: string;
  width: number;
  typing: boolean;
  speed: number;
  cursor: boolean;
  animated: boolean;
  color: ColorValue;
  borderColor: ColorValue;
}): ReactNode {
  const lines = wrapText(text, Math.max(4, width), 'wrap');
  const shown = useTyped(text, speed, animated && typing);
  const total = graphemes(text).length;
  const done = shown >= total;
  const blink = useTicker(530, animated && cursor && done);
  const cursorOn = cursor && (!done || blink % 2 === 0);
  const inner = Math.max(...lines.map((l) => stringWidth(l)), 1) + (cursor ? 1 : 0);

  // Reveal `shown` characters across the wrapped lines (wrapping drops break spaces).
  let budget = Math.round((shown / Math.max(1, total)) * lines.reduce((n, l) => n + graphemes(l).length, 0));
  if (done) budget = Number.POSITIVE_INFINITY;
  let cursorPlaced = false;
  const rows = lines.map((line, i) => {
    const chars = graphemes(line);
    const visible = chars.slice(0, Math.max(0, Math.min(chars.length, budget))).join('');
    budget -= chars.length;
    const last = i === lines.length - 1;
    const here = !cursorPlaced && (budget < 0 || last);
    if (here) cursorPlaced = true;
    const c = here && cursorOn ? '█' : '';
    const pad = ' '.repeat(Math.max(0, inner - stringWidth(visible) - stringWidth(c)));
    return { visible, c, pad };
  });

  return (
    <Box flexDirection="column" flexShrink={0}>
      <Text color={borderColor} wrap="truncate">{` ╭${'─'.repeat(inner + 2)}╮`}</Text>
      {rows.map((r, i) => (
        <Text key={i} wrap="truncate">
          <Text color={borderColor}>{i === 0 ? '─┤ ' : ' │ '}</Text>
          <Text color={color}>{r.visible}</Text>
          <Text color={color}>{r.c}</Text>
          <Text>{r.pad}</Text>
          <Text color={borderColor}>{' │'}</Text>
        </Text>
      ))}
      <Text color={borderColor} wrap="truncate">{` ╰${'─'.repeat(inner + 2)}╯`}</Text>
    </Box>
  );
}

/**
 * Bit, the Y-TUI mascot: a tiny retro CRT workstation drawn in block glyphs.
 * Black and white by default (every colour is a prop). Click to poke it.
 *
 * ```tsx
 * <Mascot mood="thinking" say="> LOADING MODULES…" />
 * <Bit size="sm" mood="happy" />
 * ```
 */
export function Mascot({
  mood = 'idle',
  size = 'md',
  animated: animatedProp = true,
  color = 'text',
  screen = 'bg',
  faceColor,
  detailColor = 'textMuted',
  say,
  typing = true,
  typeSpeed = 35,
  cursor = true,
  bubbleWidth = 28,
  bubbleColor = 'text',
  bubbleBorderColor = 'textMuted',
  onClick,
}: MascotProps): ReactNode {
  const reduced = useReducedMotion();
  const animated = animatedProp && !reduced;
  const [reaction, setReaction] = useState<Reaction>(null);
  const shownMood: MascotMood = reaction === 'startled' ? 'surprised' : reaction === 'pleased' ? 'wink' : mood;
  const tick = useTicker(TICK, animated && MOVING.has(shownMood));

  useTimeout(
    () => {
      setReaction(reaction === 'startled' && animated ? 'pleased' : null);
    },
    reaction === null ? null : reaction === 'startled' ? 450 : 700,
  );

  const palette: Record<string, ColorValue> = { B: color, S: screen, F: faceColor ?? color, M: detailColor };
  const rows = encode(composeFace(size, faceFor(shownMood, tick, animated)));
  const width = RIGS[size].frame[0]?.length ?? 0;

  const art = (
    <Box
      flexDirection="column"
      flexShrink={0}
      width={width}
      onClick={() => {
        setReaction('startled');
        onClick?.();
      }}
    >
      {rows.map((runs, y) => (
        <Text key={y} wrap="truncate">
          {runs.map((run, i) => (
            <Text key={i} {...(run.fg === null ? {} : { color: palette[run.fg] })} {...(run.bg === null ? {} : { bg: palette[run.bg] })}>
              {run.text}
            </Text>
          ))}
        </Text>
      ))}
    </Box>
  );

  // The zZ slot follows the `mood` prop, so a poke does not shift the layout.
  const zz = mood !== 'sleeping'
    ? null
    : shownMood === 'sleeping'
      ? sleepLines(rows.length, animated ? Math.floor(tick / 5) : STILL_SLEEP_PHASE)
      : sleepLines(rows.length, -1);

  if (zz === null && say === undefined) return art;
  return (
    <Box alignItems="center" flexShrink={0}>
      {art}
      {zz === null ? null : (
        <Box flexDirection="column" alignSelf="flex-start" width={4} flexShrink={0} marginLeft={1}>
          {zz.map((line, i) => (
            <Text key={i} color={detailColor} wrap="truncate">{line === '' ? ' ' : line}</Text>
          ))}
        </Box>
      )}
      {say === undefined ? null : (
        <Box marginLeft={zz === null ? 1 : 0}>
          <Bubble
            text={say}
            width={bubbleWidth}
            typing={typing}
            speed={typeSpeed}
            cursor={cursor}
            animated={animated}
            color={bubbleColor}
            borderColor={bubbleBorderColor}
          />
        </Box>
      )}
    </Box>
  );
}

/** Alias of `Mascot`: Bit, the Y-TUI mascot. */
export const Bit = Mascot;

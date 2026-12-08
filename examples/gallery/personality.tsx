import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Box,
  Mascot,
  Text,
  Typewriter,
  graphemes,
  useAnimation,
  useInput,
  useInterval,
  useReducedMotion,
  useTimeout,
  type BootLine,
  type MascotMood,
  type MascotSize,
} from '../../src/index.js';

/**
 * The gallery's retro-computer personality: Bit in the header, typed section titles,
 * the boot log and the status line. Every timer runs on the app clock, so a
 * `renderTest` snapshot after `t.advance(ms)` is exact.
 */

/** The boot log names the gallery's sections. */
export const BOOT_LINES: readonly BootLine[] = [
  'TYPOGRAPHY',
  'LAYOUT',
  'CARDS',
  'CONTROLS',
  'OVERLAYS',
  'DATA',
  'FEEDBACK',
  'THEME',
  'RETRO',
  { label: 'BIT', status: 'AWAKE' },
];

/** Boot timing: about 1.7 s in all, any key skips it. */
export const BOOT_TIMING = { lineDelay: 70, memoryDuration: 400, hold: 400 } as const;

/** What Bit says when a section has loaded. Terse, upper case, system voice, at most 24 cells. */
export const SECTION_LINES: Readonly<Record<string, string>> = {
  Overview: 'READY. 10 SECTIONS OK.',
  Typography: 'TYPOGRAPHY OK. 3 FONTS.',
  Layout: 'FLEXBOX ONLINE. GRID OK.',
  Cards: 'CARDS DEALT. PICK ONE.',
  Controls: 'INPUTS OK. TRY TAB.',
  Overlays: 'PORTALS OPEN. TRY S/E/U.',
  Data: 'DATA LOADED. 0 ERRORS.',
  Feedback: 'ALL INDICATORS GO.',
  Theme: 'PALETTE OK. PRESS T.',
  Retro: 'HI, I AM BIT. POKE ME.',
};

/** Seconds without input before Bit falls asleep. */
export const SLEEP_AFTER = 30;

/** A Bit reaction requested by a section (see `GalleryState.react`). */
export interface BitEvent {
  id: number;
  mood: MascotMood;
  line: string;
}

/** Calls `onExpire` once, `ms` after mounting, on the app clock. Key it to restart. */
function Expire({ ms, onExpire }: { ms: number; onExpire: () => void }): ReactNode {
  useTimeout(onExpire, ms);
  return null;
}

/** `line` typed out on the app clock (instant under reduced motion); restarts when it changes. */
function useTypedLine(line: string, speed = 30): string {
  const chars = useMemo(() => graphemes(line), [line]);
  const [typing, setTyping] = useState(line);
  // While `typing` lags behind `line` the animation is held at 0, then it starts over.
  const anim = useAnimation({ duration: Math.max(1, chars.length * speed), active: typing === line });
  useEffect(() => {
    if (typing !== line) setTyping(line);
  }, [typing, line]);
  return chars.slice(0, Math.round(anim.linear * chars.length)).join('');
}

/**
 * Bit, living in the gallery header. Idle normally, thinking for a moment after a section
 * switch, happy or sad when a section reports success or an error, asleep after
 * `SLEEP_AFTER` seconds without a key, startled when clicked (built into `Mascot`).
 */
export function GalleryBit({
  section,
  themeId,
  event,
  size = 'sm',
  showBubble = true,
  bubbleWidth = 24,
}: {
  section: string;
  themeId: string;
  event: BitEvent | null;
  size?: MascotSize | undefined;
  showBubble?: boolean | undefined;
  bubbleWidth?: number | undefined;
}): ReactNode {
  const reduced = useReducedMotion();
  const [idle, setIdle] = useState(0);
  const [settled, setSettled] = useState(section);
  const [expired, setExpired] = useState<number | null>(null);

  useInterval(() => {
    setIdle((s) => Math.min(SLEEP_AFTER, s + 1));
  }, 1000);
  // Global, so keys still count while a modal traps focus. It never stops propagation.
  useInput(
    () => {
      setIdle(0);
    },
    { global: true },
  );
  // The sidebar swallows arrow keys, so a section or theme change counts as activity too.
  useEffect(() => {
    setIdle(0);
  }, [section, themeId, event?.id]);

  const asleep = idle >= SLEEP_AFTER;
  const thinking = !reduced && settled !== section;
  const reacting = event !== null && event.id !== expired;
  const [mood, line]: [MascotMood, string] = asleep
    ? ['sleeping', 'IDLE. PRESS ANY KEY.']
    : reacting
      ? [event.mood, event.line]
      : thinking
        ? ['thinking', `> LOADING ${section.toUpperCase()}…`]
        : ['idle', SECTION_LINES[section] ?? 'READY.'];
  const said = useTypedLine(line);

  return (
    // Sized for the longest line (art 12, gap 1, bubble frame 5, cursor 1), so typing never moves Bit.
    <Box flexShrink={0} width={showBubble ? 12 + 1 + bubbleWidth + 1 + 5 : undefined} overflow="hidden">
      {thinking ? (
        <Expire
          key={section}
          ms={600}
          onExpire={() => {
            setSettled(section);
          }}
        />
      ) : null}
      {reacting ? (
        <Expire
          key={event.id}
          ms={event.mood === 'sad' ? 2600 : 1800}
          onExpire={() => {
            setExpired(event.id);
          }}
        />
      ) : null}
      <Mascot
        mood={mood}
        size={size}
        animated={!reduced}
        {...(showBubble ? { say: said, typing: false, bubbleWidth } : {})}
        onClick={() => {
          setIdle(0);
        }}
      />
    </Box>
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** `SYS OK · MEM 640K · UP 00:00:07`: uptime from the app clock, never the wall clock. */
export function StatusLine({ compact = false }: { compact?: boolean | undefined }): ReactNode {
  const [up, setUp] = useState(0);
  useInterval(() => {
    setUp((s) => s + 1);
  }, 1000);
  const time = `${pad2(Math.floor(up / 3600))}:${pad2(Math.floor(up / 60) % 60)}:${pad2(up % 60)}`;
  return (
    <Text color="textGhost" wrap="truncate">
      {compact ? `UP ${time}` : `SYS OK · MEM 640K · UP ${time}`}
    </Text>
  );
}

/** Width of `StatusLine` in cells. */
export function statusLineWidth(compact: boolean): number {
  return compact ? 11 : 31;
}

/** A large section title typed out on enter, over a full-length rule. */
export function SectionTitle({ label }: { label: string }): ReactNode {
  return (
    <Box flexDirection="column" alignSelf="flex-start">
      <Typewriter key={label} text={label} speed={45} bold color="text" wrap="truncate" />
      <Text color="borderInput" wrap="truncate-end">
        {'▔'.repeat(Math.max(1, graphemes(label).length))}
      </Text>
    </Box>
  );
}

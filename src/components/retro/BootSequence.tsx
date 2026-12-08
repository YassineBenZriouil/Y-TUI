import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { stringWidth } from '../../core/width.js';
import { useInput } from '../../hooks/hooks.js';
import { useAnimation } from '../../hooks/motion.js';
import type { ColorValue } from '../../theme/theme.js';
import { Cursor } from './Cursor.js';

/** One line of the boot log: a plain label (status `OK`), or a label with its own status (`null` for none). */
export type BootLine = string | { label: string; status?: string | null | undefined };

export const DEFAULT_BOOT_LINES: readonly BootLine[] = ['CORE', 'LAYOUT', 'THEME', 'INPUT', 'COMPONENTS'];

export interface BootSequenceProps {
  /** First line. Default `Y-TUI SYSTEM v0.1.0`. */
  title?: string | undefined;
  /** Optional second line under the title. */
  subtitle?: string | undefined;
  /** Memory to count up to, in K; `false` skips the memory check. Default 65536. */
  memory?: number | false | undefined;
  /** Header above the module lines; `null` hides it. Default `> LOADING MODULES…`. */
  loadingText?: string | null | undefined;
  /** Module lines, each followed by a dot leader and its status. Default core, layout, theme, input, components. */
  lines?: readonly BootLine[] | undefined;
  /** Last line. Default `READY.` */
  readyText?: string | undefined;
  /** Milliseconds between lines. Default 110. */
  lineDelay?: number | undefined;
  /** How long the memory check counts, in ms. Default 500. */
  memoryDuration?: number | undefined;
  /** How long `READY.` stays before the sequence finishes, in ms. Default 600. */
  hold?: number | undefined;
  /** Width of a module line including its dot leader and status. Default 34. */
  width?: number | undefined;
  /** Any key or a click finishes the sequence at once. Default true. */
  skippable?: boolean | undefined;
  /** Called once when the sequence finishes (played out, skipped, or at once under reduced motion). */
  onDone?: (() => void) | undefined;
  /** Rendered in place of the log once the sequence finishes. Without children the finished log stays, with a blinking cursor. */
  children?: ReactNode;
  /** Log text. Default: inherited. */
  color?: ColorValue | undefined;
  /** Dot leaders. Default `textMuted`. */
  mutedColor?: ColorValue | undefined;
  /** Status words (`OK`). Default: inherited. */
  statusColor?: ColorValue | undefined;
  /** Default: inherited. */
  cursorColor?: ColorValue | undefined;
}

interface Timeline {
  memStart: number;
  memEnd: number;
  header: number;
  line: (i: number) => number;
  status: (i: number) => number;
  ready: number;
  end: number;
}

function timeline(lineCount: number, lineDelay: number, memoryDuration: number, hasMemory: boolean, hold: number): Timeline {
  const memStart = hasMemory ? lineDelay : 0;
  const memEnd = hasMemory ? memStart + memoryDuration : 0;
  const header = memEnd + lineDelay;
  const line = (i: number): number => header + (i + 1) * lineDelay;
  const status = (i: number): number => line(i) + Math.round(lineDelay / 2);
  const ready = line(lineCount) + lineDelay;
  return { memStart, memEnd, header, line, status, ready, end: ready + hold };
}

function normalise(line: BootLine): { label: string; status: string | null } {
  if (typeof line === 'string') return { label: line, status: 'OK' };
  return { label: line.label, status: line.status === undefined ? 'OK' : line.status };
}

/**
 * A retro power-on log: a title, a memory check counting up, module lines
 * ending in `OK`, then `READY.`. Any key or click skips it; under reduced
 * motion it is skipped from the start. Once finished it renders `children`.
 *
 * ```tsx
 * <BootSequence lines={['NETWORK', { label: 'CACHE', status: 'WARM' }]}>
 *   <App />
 * </BootSequence>
 * ```
 */
export function BootSequence({
  title = 'Y-TUI SYSTEM v0.1.0',
  subtitle,
  memory = 65536,
  loadingText = '> LOADING MODULES…',
  lines = DEFAULT_BOOT_LINES,
  readyText = 'READY.',
  lineDelay = 110,
  memoryDuration = 500,
  hold = 600,
  width = 34,
  skippable = true,
  onDone,
  children,
  color,
  mutedColor = 'textMuted',
  statusColor,
  cursorColor,
}: BootSequenceProps): ReactNode {
  const hasMemory = memory !== false && memory > 0;
  const tl = timeline(lines.length, Math.max(0, lineDelay), Math.max(0, memoryDuration), hasMemory, Math.max(0, hold));
  const [skipped, setSkipped] = useState(false);
  const anim = useAnimation({ duration: tl.end, active: !skipped });
  const done = skipped || anim.done;
  // Under reduced motion or once skipped, show the finished log.
  const t = done ? tl.end : anim.elapsed;

  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const fired = useRef(false);
  useEffect(() => {
    if (done && !fired.current) {
      fired.current = true;
      doneRef.current?.();
    }
  }, [done]);

  useInput(
    (e) => {
      e.stopPropagation();
      e.preventDefault();
      setSkipped(true);
    },
    { isActive: skippable && !done },
  );

  if (done && children !== undefined) return children;

  const rows: ReactNode[] = [];
  rows.push(
    <Text key="title" color={color} bold>
      {title}
    </Text>,
  );
  if (subtitle !== undefined) {
    rows.push(
      <Text key="subtitle" color={color}>
        {subtitle}
      </Text>,
    );
  }
  rows.push(<Text key="gap1"> </Text>);

  if (hasMemory && t >= tl.memStart) {
    const span = tl.memEnd - tl.memStart;
    const p = span <= 0 || t >= tl.memEnd ? 1 : (t - tl.memStart) / span;
    const shown = p >= 1 ? memory : Math.floor((memory * p) / 1024) * 1024;
    rows.push(
      <Text key="memory" color={color}>
        {`MEMORY CHECK ${String(shown).padStart(String(memory).length)}K`}
        {p >= 1 ? <Text color={statusColor}> OK</Text> : null}
      </Text>,
    );
  }

  if (loadingText !== null && t >= tl.header) {
    rows.push(
      <Text key="header" color={color}>
        {loadingText}
      </Text>,
    );
  }

  lines.forEach((raw, i) => {
    if (t < tl.line(i)) return;
    const { label, status } = normalise(raw);
    const statusShown = status !== null && t >= tl.status(i);
    const statusW = status === null ? 0 : stringWidth(status) + 1;
    const dots = Math.max(2, width - 2 - stringWidth(label) - 1 - statusW);
    rows.push(
      <Text key={`line-${i}`} color={color} wrap="truncate">
        {`  ${label} `}
        <Text color={mutedColor}>{'.'.repeat(dots)}</Text>
        {statusShown ? <Text color={statusColor}>{` ${status}`}</Text> : null}
      </Text>,
    );
  });

  if (t >= tl.ready) {
    rows.push(<Text key="gap2"> </Text>);
    rows.push(
      <Text key="ready" color={color}>
        {readyText}
      </Text>,
    );
    rows.push(<Cursor key="cursor" color={cursorColor ?? color} />);
  } else {
    rows.push(<Cursor key="cursor" blink={false} color={cursorColor ?? color} />);
  }

  return (
    <Box
      flexDirection="column"
      flexGrow={1}
      {...(skippable && !done
        ? {
            onClick: () => {
              setSkipped(true);
            },
          }
        : {})}
    >
      {rows}
    </Box>
  );
}

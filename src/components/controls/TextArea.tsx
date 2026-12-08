import { useRef, useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus, measureElement } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { KeyEvent, MouseEvent, WheelEvent } from '../../core/events.js';
import type { DimensionAuto } from '../../core/styles.js';
import type { YElement } from '../../core/dom.js';
import { graphemes, stringWidth } from '../../core/width.js';
import { useCaretBlink, useControllableState } from './internal.js';
import { applyEditKey, insertText } from './editing.js';
import { FieldFrame, hasError } from './field.js';

export interface TextAreaProps {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
  /** Called on Ctrl+Enter / Alt+Enter (where the terminal reports them) and Ctrl+S. Enter inserts a newline. */
  onSubmit?: ((value: string) => void) | undefined;
  placeholder?: string | undefined;
  label?: ReactNode;
  error?: ReactNode;
  hint?: ReactNode;
  maxLength?: number | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Visible text rows. Default 4. */
  rows?: number | undefined;
  width?: DimensionAuto | undefined;
  flexGrow?: number | undefined;
  /** Show a `12 / 280` counter under the field (needs `maxLength`, or shows the length). */
  showCount?: boolean | undefined;
  bg?: ColorValue | undefined;
  color?: ColorValue | undefined;
  borderColor?: ColorValue | undefined;
  focusColor?: ColorValue | undefined;
  errorColor?: ColorValue | undefined;
  placeholderColor?: ColorValue | undefined;
  cursorColor?: ColorValue | undefined;
  /** Blink the block caret (on the app clock, solid while typing). Default true; always solid under reduced motion. */
  blinkCaret?: boolean | undefined;
  labelColor?: ColorValue | undefined;
}

interface VisualRow {
  /** Grapheme index of the first character. */
  start: number;
  /** Grapheme index after the last character (excluding the newline). */
  end: number;
  /** Ends a logical line (followed by a newline or the end of the text). */
  hard: boolean;
}

/** Split graphemes into visual rows, word-wrapping at `width` cells (long words break). */
function layoutRows(g: readonly string[], width: number): VisualRow[] {
  const rows: VisualRow[] = [];
  let start = 0;
  let w = 0;
  let lastBreak = -1; // index after the last space in the current row
  for (let i = 0; i <= g.length; i++) {
    const ch = g[i];
    if (ch === undefined || ch === '\n') {
      rows.push({ start, end: i, hard: true });
      start = i + 1;
      w = 0;
      lastBreak = -1;
      continue;
    }
    const cw = stringWidth(ch);
    if (w + cw > width && i > start && (ch !== ' ' || w + cw > width + 1)) {
      const end = lastBreak > start ? lastBreak : i;
      rows.push({ start, end, hard: false });
      start = end;
      w = stringWidth(g.slice(start, i).join(''));
      lastBreak = -1;
    }
    w += cw;
    if (ch === ' ') lastBreak = i + 1;
  }
  return rows;
}

function rowOf(rows: readonly VisualRow[], cursor: number): number {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r] as VisualRow;
    if (cursor >= row.start && (cursor < row.end || (cursor === row.end && row.hard))) return r;
  }
  return Math.max(0, rows.length - 1);
}

function indexAtX(g: readonly string[], row: VisualRow, x: number): number {
  let w = 0;
  for (let i = row.start; i < row.end; i++) {
    const cw = stringWidth(g[i] as string);
    if (w + cw / 2 > x) return i;
    w += cw;
  }
  return row.end;
}

/**
 * A multi-line text field with soft wrapping and vertical scrolling. Enter
 * inserts a newline; Ctrl+S (or Ctrl/Alt+Enter) submits. Arrows move by
 * visual row; the mouse places the caret and the wheel scrolls.
 */
export function TextArea(props: TextAreaProps): ReactNode {
  const { placeholder, label, error, hint, maxLength, disabled = false, readOnly = false, rows: visibleRows = 4, width = '100%' } = props;
  const theme = useTheme();
  const [value, setValue] = useControllableState(props.value, props.defaultValue ?? '', props.onChange);
  const [cursorState, setCursor] = useState<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const goalX = useRef<number | null>(null);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const textRef = useRef<YElement | null>(null);
  const [innerWidth, setInnerWidth] = useState(0);

  const g = graphemes(value);
  const cursor = Math.min(cursorState ?? g.length, g.length);
  // One column stays free for the caret at the end of a full row.
  const wrapWidth = innerWidth > 1 ? innerWidth - 1 : 10_000;
  const rows = layoutRows(g, wrapWidth);
  const caretRow = rowOf(rows, cursor);

  // Keep the caret row visible.
  let top = Math.min(scrollTop, Math.max(0, rows.length - visibleRows));
  if (caretRow < top) top = caretRow;
  if (caretRow >= top + visibleRows) top = caretRow - visibleRows + 1;
  if (top !== scrollTop) setScrollTop(top);

  const move = (next: number, keepGoal = false): void => {
    if (!keepGoal) goalX.current = null;
    setCursor(next);
  };

  const onKeyDown = (e: KeyEvent): void => {
    if (disabled || e.key === 'tab' || e.key === 'escape') return;
    const stop = (): void => {
      e.stopPropagation();
      e.preventDefault();
    };
    if (e.key === 'up' || e.key === 'down' || e.key === 'pageup' || e.key === 'pagedown') {
      const step = e.key === 'up' ? -1 : e.key === 'down' ? 1 : e.key === 'pageup' ? -visibleRows : visibleRows;
      const cur = rows[caretRow] as VisualRow;
      const x = goalX.current ?? stringWidth(g.slice(cur.start, cursor).join(''));
      goalX.current = x;
      const target = Math.max(0, Math.min(rows.length - 1, caretRow + step));
      if (target === caretRow) move(step < 0 ? 0 : g.length);
      else move(indexAtX(g, rows[target] as VisualRow, x), true);
      stop();
      return;
    }
    if (e.ctrl && e.key === 's') {
      if (props.onSubmit === undefined) return;
      props.onSubmit(value);
      stop();
      return;
    }
    const r = applyEditKey({ value, cursor }, e, { multiline: true, maxLength });
    switch (r.kind) {
      case 'ignored':
        return;
      case 'move':
        move(r.cursor);
        break;
      case 'edit':
        if (readOnly) return;
        setValue(r.state.value);
        move(r.state.cursor);
        break;
      case 'submit':
        if (props.onSubmit === undefined) return;
        props.onSubmit(value);
        break;
    }
    stop();
  };

  const onPaste = (e: KeyEvent): void => {
    if (disabled || readOnly) return;
    const next = insertText({ value, cursor }, e.text, maxLength, true);
    setValue(next.value);
    move(next.cursor);
    e.stopPropagation();
    e.preventDefault();
  };

  const onMouseDown = (e: MouseEvent): void => {
    if (disabled) return;
    const rect = measureElement(textRef.current);
    const r = Math.max(0, Math.min(rows.length - 1, top + e.y - rect.y));
    move(indexAtX(g, rows[r] as VisualRow, e.x - rect.x));
  };

  const onWheel = (e: WheelEvent): void => {
    const max = Math.max(0, rows.length - visibleRows);
    const next = Math.max(0, Math.min(max, top + e.deltaY));
    if (next === top) return;
    setScrollTop(next);
    // Drag the caret along so the view does not snap back.
    const cur = rows[caretRow] as VisualRow;
    const x = stringWidth(g.slice(cur.start, cursor).join(''));
    if (caretRow < next) move(indexAtX(g, rows[next] as VisualRow, x));
    else if (caretRow >= next + visibleRows) move(indexAtX(g, rows[next + visibleRows - 1] as VisualRow, x));
    e.stopPropagation();
  };

  const err = hasError(error);
  const fg = props.color ?? (disabled ? 'textDisabled' : 'text');
  const caret = props.cursorColor ?? 'focusRing';
  const caretText = props.bg ?? 'recessed';
  const showCaret = isFocused && !disabled;
  // A blinking block caret on the app clock; solid while typing and under reduced motion.
  const caretOn = useCaretBlink(showCaret, `${value}\u0000${cursor}`, props.blinkCaret ?? true);
  const caretStyle = caretOn ? { bg: caret, color: caretText } : {};

  const lines: ReactNode[] = [];
  if (g.length === 0 && placeholder !== undefined && placeholder !== '') {
    const pg = graphemes(placeholder);
    lines.push(
      <Text key="p" color={props.placeholderColor ?? 'placeholder'}>
        {showCaret ? (
          <Text {...caretStyle}>
            {pg[0] ?? ' '}
          </Text>
        ) : (
          (pg[0] ?? '')
        )}
        {pg.slice(1).join('')}
      </Text>,
    );
  } else {
    for (let r = top; r < Math.min(rows.length, top + visibleRows); r++) {
      const row = rows[r] as VisualRow;
      const text = g.slice(row.start, row.end);
      if (showCaret && r === caretRow) {
        const rel = cursor - row.start;
        lines.push(
          <Text key={r} color={fg}>
            {text.slice(0, rel).join('')}
            <Text {...caretStyle}>
              {text[rel] ?? ' '}
            </Text>
            {text.slice(rel + 1).join('')}
          </Text>,
        );
      } else {
        lines.push(
          <Text key={r} color={fg}>
            {text.length === 0 ? ' ' : text.join('')}
          </Text>,
        );
      }
    }
  }

  const count = props.showCount === true ? `${g.length}${maxLength !== undefined ? ` / ${maxLength}` : ''}` : undefined;
  const scrollable = rows.length > visibleRows;

  return (
    <FieldFrame
      label={label}
      error={error}
      hint={hint ?? (count !== undefined ? <Box justifyContent="flex-end"><Text color="textMuted">{count}</Text></Box> : undefined)}
      width={width}
      flexGrow={props.flexGrow}
      labelColor={props.labelColor}
      errorColor={props.errorColor}
      disabled={disabled}
    >
      <Box
        {...focusProps}
        borderStyle={theme.borderStyle}
        borderColor={err ? (props.errorColor ?? 'danger') : isFocused ? (props.focusColor ?? 'focusRing') : (props.borderColor ?? 'borderInput')}
        bg={props.bg ?? 'recessed'}
        backgroundClip="padding-box"
        paddingLeft={1}
        flexShrink={0}
        height={visibleRows + 2}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onMouseDown={onMouseDown}
        onWheel={onWheel}
      >
        <Box
          ref={textRef}
          flexDirection="column"
          flexGrow={1}
          flexShrink={1}
          overflow="hidden"
          onLayout={(r) => {
            setInnerWidth(r.width);
          }}
        >
          {lines}
        </Box>
        <Box flexDirection="column" width={1} flexShrink={0}>
          {scrollable
            ? Array.from({ length: visibleRows }, (_, i) => {
                const thumbSize = Math.max(1, Math.round((visibleRows * visibleRows) / rows.length));
                const maxTop = rows.length - visibleRows;
                const thumbTop = Math.round(((visibleRows - thumbSize) * top) / Math.max(1, maxTop));
                const on = i >= thumbTop && i < thumbTop + thumbSize;
                return (
                  <Text key={i} color={on ? 'textGhost' : 'borderInput'}>
                    {on ? '┃' : '│'}
                  </Text>
                );
              })
            : null}
        </Box>
      </Box>
    </FieldFrame>
  );
}

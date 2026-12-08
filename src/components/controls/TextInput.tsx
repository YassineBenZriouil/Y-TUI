import { useRef, useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus, measureElement } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { KeyEvent, MouseEvent } from '../../core/events.js';
import type { DimensionAuto } from '../../core/styles.js';
import type { YElement } from '../../core/dom.js';
import { graphemes, stringWidth } from '../../core/width.js';
import { useCaretBlink, useControllableState } from './internal.js';
import { applyEditKey, insertText } from './editing.js';
import { FieldFrame, hasError } from './field.js';

export interface TextInputProps {
  /** Controlled value. */
  value?: string | undefined;
  /** Initial value when uncontrolled. */
  defaultValue?: string | undefined;
  /** Called with the new value on every edit. */
  onChange?: ((value: string) => void) | undefined;
  /** Called with the value when Enter is pressed. */
  onSubmit?: ((value: string) => void) | undefined;
  /** Shown while the value is empty. An example, not the label: *e.g. Tokyo*. */
  placeholder?: string | undefined;
  /** Label above the field (uppercased, muted). */
  label?: ReactNode;
  /** Error message below the field (red edge, red mark). `true` sets only the red edge. */
  error?: ReactNode;
  /** Help text below the field (hidden while an error shows). */
  hint?: ReactNode;
  /** Mask characters, for passwords. `true` uses `•`. */
  mask?: boolean | string | undefined;
  /** Shorthand for `mask`. */
  password?: boolean | undefined;
  /** Maximum length in characters (graphemes). */
  maxLength?: number | undefined;
  disabled?: boolean | undefined;
  /** Focusable and selectable caret, but no edits. */
  readOnly?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Width of the whole field. Default 100% of the container. */
  width?: DimensionAuto | undefined;
  flexGrow?: number | undefined;
  /** A glyph or element inside the field, left of the text (for example a search icon). */
  prefix?: ReactNode;
  /** A glyph or element inside the field, right of the text. */
  suffix?: ReactNode;
  /** `boxed` (default, rounded edge, three rows) or `plain` (one row, no edge). */
  variant?: 'boxed' | 'plain' | undefined;
  onFocus?: (() => void) | undefined;
  onBlur?: (() => void) | undefined;
  /** Field ground (`recessed`). */
  bg?: ColorValue | undefined;
  /** Text colour (`text`). */
  color?: ColorValue | undefined;
  /** Edge colour (`borderInput`). */
  borderColor?: ColorValue | undefined;
  /** Edge colour while focused (`focusRing`). */
  focusColor?: ColorValue | undefined;
  /** Edge and mark colour in the error state (`danger`). */
  errorColor?: ColorValue | undefined;
  /** Placeholder colour (`placeholder`). */
  placeholderColor?: ColorValue | undefined;
  /** Caret colour (`focusRing`); the character under it is drawn in the ground colour. */
  cursorColor?: ColorValue | undefined;
  /** Blink the block caret (on the app clock, solid while typing). Default true; always solid under reduced motion. */
  blinkCaret?: boolean | undefined;
  /** Label colour (`textMuted`). */
  labelColor?: ColorValue | undefined;
}

/**
 * A single-line text field. Arrows, Home/End, Ctrl+A/E, word jumps
 * (Ctrl/Alt+arrows), Backspace/Delete, Ctrl+U/K/W, paste, click to place the
 * caret. Scrolls horizontally when the text is wider than the field.
 *
 * ```tsx
 * <TextInput label="City" placeholder="e.g. Tokyo" value={city} onChange={setCity} onSubmit={search} />
 * ```
 */
export function TextInput(props: TextInputProps): ReactNode {
  const {
    placeholder,
    label,
    error,
    hint,
    maxLength,
    disabled = false,
    readOnly = false,
    width = '100%',
    variant = 'boxed',
    prefix,
    suffix,
  } = props;
  const theme = useTheme();
  const [value, setValue] = useControllableState(props.value, props.defaultValue ?? '', props.onChange);
  const [cursorState, setCursor] = useState<number | null>(null);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const textRef = useRef<YElement | null>(null);
  const [innerWidth, setInnerWidth] = useState(0);
  const scrollRef = useRef(0);

  const maskChar = props.password === true || props.mask === true ? '•' : typeof props.mask === 'string' ? props.mask : undefined;
  const g = graphemes(value);
  // Caret defaults to the end of the value (as when a web input gains focus by Tab).
  const cursor = Math.min(cursorState ?? g.length, g.length);
  const shown = maskChar !== undefined ? g.map(() => maskChar) : g;

  const edit = (next: { value: string; cursor: number }): void => {
    if (readOnly) return;
    setValue(next.value);
    setCursor(next.cursor);
  };

  const onKeyDown = (e: KeyEvent): void => {
    if (disabled) return;
    if (e.key === 'tab' || e.key === 'escape') return;
    if ((e.key === 'up' || e.key === 'down') && !e.ctrl && !e.meta) return;
    const r = applyEditKey({ value, cursor }, e, { multiline: false, maxLength });
    switch (r.kind) {
      case 'ignored':
        return;
      case 'move':
        setCursor(r.cursor);
        break;
      case 'edit':
        if (readOnly) return;
        edit(r.state);
        break;
      case 'submit':
        if (props.onSubmit === undefined) return;
        props.onSubmit(value);
        break;
    }
    e.stopPropagation();
    e.preventDefault();
  };

  const onPaste = (e: KeyEvent): void => {
    if (disabled || readOnly) return;
    edit(insertText({ value, cursor }, e.text, maxLength, false));
    e.stopPropagation();
    e.preventDefault();
  };

  // Horizontal scroll: keep the caret (one extra cell at the end) inside the field.
  const avail = Math.max(1, innerWidth);
  let scroll = Math.min(scrollRef.current, cursor);
  if (innerWidth > 0) {
    while (scroll < cursor && stringWidth(shown.slice(scroll, cursor).join('')) + 1 > avail) scroll++;
  } else {
    scroll = 0;
  }
  // Use the space on the left again when text was deleted from the end.
  while (scroll > 0 && stringWidth(shown.slice(scroll - 1).join('')) + 1 <= avail) scroll--;
  scrollRef.current = scroll;

  const visible: string[] = [];
  let used = 0;
  for (let i = scroll; i < shown.length; i++) {
    const s = shown[i] as string;
    const w = stringWidth(s);
    if (innerWidth > 0 && used + w > avail) break;
    visible.push(s);
    used += w;
  }

  const onMouseDown = (e: MouseEvent): void => {
    if (disabled) return;
    const rect = measureElement(textRef.current);
    const target = e.x - rect.x;
    let x = 0;
    let i = scroll;
    while (i < shown.length) {
      const w = stringWidth(shown[i] as string);
      if (x + w / 2 > target) break;
      x += w;
      i++;
    }
    setCursor(i);
  };

  const err = hasError(error);
  const fg = props.color ?? (disabled ? 'textDisabled' : 'text');
  const caret = props.cursorColor ?? 'focusRing';
  const caretText = props.bg ?? (variant === 'boxed' ? 'recessed' : 'bg');
  const showCaret = isFocused && !disabled;
  // A blinking block caret on the app clock; solid while typing and under reduced motion.
  const caretOn = useCaretBlink(showCaret, `${value}\u0000${cursor}`, props.blinkCaret ?? true);
  const caretStyle = caretOn ? { bg: caret, color: caretText } : {};

  let content: ReactNode;
  if (g.length === 0 && placeholder !== undefined && placeholder !== '') {
    const pg = graphemes(placeholder);
    content = showCaret ? (
      <Text color={props.placeholderColor ?? 'placeholder'}>
        <Text {...caretStyle}>
          {pg[0] ?? ' '}
        </Text>
        {pg.slice(1).join('')}
      </Text>
    ) : (
      <Text color={props.placeholderColor ?? 'placeholder'}>{placeholder}</Text>
    );
  } else {
    const rel = cursor - scroll;
    const before = visible.slice(0, rel).join('');
    const at = visible[rel];
    const after = visible.slice(rel + 1).join('');
    content = (
      <Text color={fg}>
        {showCaret ? before : visible.join('')}
        {showCaret ? (
          <Text {...caretStyle}>
            {at ?? ' '}
          </Text>
        ) : null}
        {showCaret ? after : null}
      </Text>
    );
  }

  const box =
    variant === 'boxed'
      ? {
          borderStyle: theme.borderStyle,
          borderColor: err ? (props.errorColor ?? 'danger') : isFocused ? (props.focusColor ?? 'focusRing') : (props.borderColor ?? 'borderInput'),
          bg: props.bg ?? 'recessed',
          backgroundClip: 'padding-box' as const,
          paddingX: 1,
          height: 3,
        }
      : { height: 1, ...(props.bg !== undefined ? { bg: props.bg } : {}) };

  return (
    <FieldFrame
      label={label}
      error={error}
      hint={hint}
      width={width}
      flexGrow={props.flexGrow}
      labelColor={props.labelColor}
      errorColor={props.errorColor}
      disabled={disabled}
    >
      <Box
        {...focusProps}
        {...box}
        gap={1}
        flexShrink={0}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onMouseDown={onMouseDown}
        onFocus={() => {
          props.onFocus?.();
        }}
        onBlur={() => {
          props.onBlur?.();
        }}
      >
        {prefix !== undefined ? typeof prefix === 'string' ? <Text color="textMuted">{prefix}</Text> : prefix : null}
        <Box
          ref={textRef}
          flexGrow={1}
          flexShrink={1}
          height={1}
          overflow="hidden"
          onLayout={(r) => {
            setInnerWidth(r.width);
          }}
        >
          {content}
        </Box>
        {suffix !== undefined ? typeof suffix === 'string' ? <Text color="textMuted">{suffix}</Text> : suffix : null}
      </Box>
    </FieldFrame>
  );
}

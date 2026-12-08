import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { Portal } from '../../primitives/Portal.js';
import { useFocus, useHover, useTerminalSize } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { KeyEvent, LayoutRect, WheelEvent } from '../../core/events.js';
import type { DimensionAuto } from '../../core/styles.js';
import { Z, edgeEnabled, normalizeOptions, useControllableState, type ChoiceOption, type NormalizedOption } from './internal.js';
import { FieldFrame, hasError } from './field.js';

export interface SelectProps<V extends string = string> {
  /** Options: strings, or `{ value, label?, description?, icon?, disabled? }`. */
  options: readonly ChoiceOption<V>[];
  value?: V | undefined;
  defaultValue?: V | undefined;
  onChange?: ((value: V) => void) | undefined;
  /** Shown while nothing is chosen. Default `Select…`. */
  placeholder?: string | undefined;
  label?: ReactNode;
  error?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean | undefined;
  /** Adds a filter row to the menu: typing narrows the options. */
  searchable?: boolean | undefined;
  /** Text shown when a search matches nothing. Default `No matches`. */
  emptyText?: string | undefined;
  /** Rows of options visible before the menu scrolls. Default 8. */
  maxVisible?: number | undefined;
  /** Width of the field. Default 100% of the container. */
  width?: DimensionAuto | undefined;
  flexGrow?: number | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Called when the menu opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Portal stacking order of the menu. Default 30 (above modals). */
  zIndex?: number | undefined;
  /** Field ground (`recessed`). */
  bg?: ColorValue | undefined;
  color?: ColorValue | undefined;
  borderColor?: ColorValue | undefined;
  focusColor?: ColorValue | undefined;
  errorColor?: ColorValue | undefined;
  placeholderColor?: ColorValue | undefined;
  labelColor?: ColorValue | undefined;
  /** Menu ground (`surface`). */
  menuBg?: ColorValue | undefined;
  /** Menu edge (`borderInput`). */
  menuBorderColor?: ColorValue | undefined;
  /** Option text (`textSecondary`; the chosen one `text`). */
  optionColor?: ColorValue | undefined;
  /** Highlighted row (`selection`). */
  highlightBg?: ColorValue | undefined;
  /** Highlighted row text (`selectionText`). */
  highlightColor?: ColorValue | undefined;
}

function matches(o: NormalizedOption, query: string): boolean {
  if (query === '') return true;
  return o.label.toLowerCase().includes(query.toLowerCase());
}

/**
 * A dropdown select. The menu opens in a portal below the field (above it
 * when there is no room). Keyboard: Enter / Space / Down open; Up/Down,
 * Home/End, PageUp/PageDown move; Enter picks; Esc closes; typing jumps to a
 * matching option (or filters, with `searchable`). Mouse: click to open, hover
 * and click to pick, wheel to scroll, click outside to close.
 *
 * ```tsx
 * <Select label="Region" options={['Europe', 'Asia', 'Americas']} value={region} onChange={setRegion} />
 * ```
 */
export function Select<V extends string = string>(props: SelectProps<V>): ReactNode {
  const { label, error, hint, disabled = false, searchable = false, maxVisible = 8, width = '100%' } = props;
  const theme = useTheme();
  const term = useTerminalSize();
  const all = normalizeOptions(props.options);
  const [value, setValue] = useControllableState<V | undefined>(props.value, props.defaultValue, props.onChange as ((v: V | undefined) => void) | undefined);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const [hovered, hoverProps] = useHover();
  const [open, setOpenState] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const [offset, setOffset] = useState(0);
  const [rect, setRect] = useState<LayoutRect | null>(null);

  const list = searchable ? all.filter((o) => matches(o, query)) : all;
  const selectedOption = all.find((o) => o.value === value);
  const visibleCount = Math.min(maxVisible, Math.max(1, list.length));

  const scrollTo = (i: number): void => {
    setHighlight(i);
    if (i < offset) setOffset(i);
    else if (i >= offset + visibleCount) setOffset(i - visibleCount + 1);
  };

  const setOpen = (next: boolean): void => {
    if (next === open) return;
    setOpenState(next);
    props.onOpenChange?.(next);
    if (next) {
      setQuery('');
      const i = Math.max(0, all.findIndex((o) => o.value === value && !o.disabled));
      const start = all[i]?.disabled === false ? i : edgeEnabled(all, false);
      setHighlight(start);
      setOffset(Math.max(0, Math.min(start - Math.floor(maxVisible / 2), all.length - Math.min(maxVisible, all.length))));
    }
  };

  const pick = (o: NormalizedOption<V> | undefined): void => {
    if (o === undefined || o.disabled) return;
    setValue(o.value);
    setOpen(false);
  };

  const move = (from: number, dir: 1 | -1, steps = 1): void => {
    let i = from;
    let left = steps;
    let j = from;
    while (left > 0) {
      j += dir;
      if (j < 0 || j >= list.length) break;
      if (!(list[j] as NormalizedOption).disabled) {
        i = j;
        left--;
      }
    }
    scrollTo(i);
  };

  const onKeyDown = (e: KeyEvent): void => {
    if (disabled) return;
    const stop = (): void => {
      e.stopPropagation();
      e.preventDefault();
    };
    if (!open) {
      if (e.key === 'down' || e.key === 'up') {
        setOpen(true);
        stop();
      }
      return;
    }
    switch (e.key) {
      case 'escape':
        setOpen(false);
        stop();
        return;
      case 'tab':
        setOpen(false);
        return;
      case 'down':
        move(highlight, 1);
        stop();
        return;
      case 'up':
        move(highlight, -1);
        stop();
        return;
      case 'pagedown':
        move(highlight, 1, visibleCount);
        stop();
        return;
      case 'pageup':
        move(highlight, -1, visibleCount);
        stop();
        return;
      case 'home':
        scrollTo(edgeEnabled(list, false));
        stop();
        return;
      case 'end':
        scrollTo(edgeEnabled(list, true));
        stop();
        return;
      case 'enter':
        pick(list[highlight]);
        stop();
        return;
      case 'space':
        if (!searchable) {
          pick(list[highlight]);
          stop();
          return;
        }
        break;
      case 'backspace':
        if (searchable) {
          setQuery(query.slice(0, -1));
          setHighlight(0);
          setOffset(0);
          stop();
        }
        return;
      default:
        break;
    }
    if (e.text !== '' && !e.ctrl && !e.meta) {
      if (searchable) {
        const q = query + e.text;
        setQuery(q);
        const next = all.filter((o) => matches(o, q));
        setHighlight(Math.max(0, next.findIndex((o) => !o.disabled)));
        setOffset(0);
      } else {
        // Typeahead: next option starting with the typed character.
        const ch = e.text.toLowerCase();
        for (let k = 1; k <= list.length; k++) {
          const i = (highlight + k) % list.length;
          const o = list[i] as NormalizedOption;
          if (!o.disabled && o.label.toLowerCase().startsWith(ch)) {
            scrollTo(i);
            break;
          }
        }
      }
      stop();
    }
  };

  const err = hasError(error);
  const edge: ColorValue = err
    ? (props.errorColor ?? 'danger')
    : isFocused || open
      ? (props.focusColor ?? 'focusRing')
      : hovered && !disabled
        ? 'textGhost'
        : (props.borderColor ?? 'borderInput');

  // Menu geometry: below the field, or above it when there is no room.
  const menuHeight = visibleCount + 2 + (searchable ? 2 : 0);
  let menu: ReactNode = null;
  if (open && rect !== null) {
    const below = rect.y + rect.height;
    const fitsBelow = below + menuHeight <= term.rows;
    const top = fitsBelow || rect.y - menuHeight < 0 ? Math.min(below, Math.max(0, term.rows - menuHeight)) : rect.y - menuHeight;
    const rows = list.slice(offset, offset + visibleCount);
    const scrollable = list.length > visibleCount;
    menu = (
      <Portal zIndex={props.zIndex ?? Z.select}>
        <Box
          position="absolute"
          top={0}
          left={0}
          width="100%"
          height="100%"
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen(false);
          }}
          onWheel={(e) => {
            e.stopPropagation();
          }}
        />
        <Box
          position="absolute"
          top={top}
          left={rect.x}
          width={rect.width}
          flexDirection="column"
          borderStyle={theme.borderStyle}
          borderColor={props.menuBorderColor ?? 'borderInput'}
          bg={props.menuBg ?? 'surface'}
          backgroundClip="padding-box"
          onMouseDown={(e) => {
            // Keep focus on the field.
            e.preventDefault();
            e.stopPropagation();
          }}
          onWheel={(e: WheelEvent) => {
            const max = Math.max(0, list.length - visibleCount);
            setOffset(Math.max(0, Math.min(max, offset + e.deltaY)));
            e.stopPropagation();
          }}
        >
          {searchable ? (
            <>
              <Box paddingX={1} gap={1}>
                <Text color="textMuted">⌕</Text>
                {query === '' ? (
                  <Text color={props.placeholderColor ?? 'placeholder'}>Type to filter</Text>
                ) : (
                  <Text color="text">
                    {query}
                    <Text bg="focusRing"> </Text>
                  </Text>
                )}
              </Box>
              <Box borderStyle="single" borderTop borderBottom={false} borderLeft={false} borderRight={false} borderColor="border" />
            </>
          ) : null}
          {rows.length === 0 ? (
            <Box paddingX={1}>
              <Text color="textMuted">{props.emptyText ?? 'No matches'}</Text>
            </Box>
          ) : null}
          {rows.map((o, k) => {
            const i = offset + k;
            const hi = i === highlight && !o.disabled;
            const chosen = o.value === value;
            const thumb = scrollable ? scrollThumb(k, visibleCount, offset, list.length) : null;
            return (
              <Box
                key={o.value}
                paddingLeft={1}
                bg={hi ? (props.highlightBg ?? 'selection') : undefined}
                onMouseMove={() => {
                  if (!o.disabled && highlight !== i) setHighlight(i);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  pick(o);
                }}
              >
                <Box flexGrow={1} flexShrink={1} gap={1}>
                  {o.icon !== undefined ? <Text color={o.disabled ? 'textDisabled' : 'textMuted'}>{o.icon}</Text> : null}
                  <Text
                    wrap="truncate"
                    bold={chosen}
                    color={o.disabled ? 'textDisabled' : hi ? (props.highlightColor ?? 'selectionText') : chosen ? 'text' : (props.optionColor ?? 'textSecondary')}
                  >
                    {o.label}
                  </Text>
                  {o.description !== undefined ? (
                    <Text wrap="truncate" color={hi ? (props.highlightColor ?? 'selectionText') : 'textMuted'}>
                      {o.description}
                    </Text>
                  ) : null}
                </Box>
                <Text color={hi ? (props.highlightColor ?? 'selectionText') : 'text'}>{chosen ? ' ✓' : '  '}</Text>
                <Text color={thumb === true ? 'textGhost' : 'borderInput'}>{thumb === null ? ' ' : thumb ? '┃' : '│'}</Text>
              </Box>
            );
          })}
        </Box>
      </Portal>
    );
  }

  return (
    <FieldFrame label={label} error={error} hint={hint} width={width} flexGrow={props.flexGrow} labelColor={props.labelColor} errorColor={props.errorColor} disabled={disabled}>
      <Box
        {...focusProps}
        {...hoverProps}
        height={3}
        flexShrink={0}
        borderStyle={theme.borderStyle}
        borderColor={edge}
        bg={props.bg ?? 'recessed'}
        backgroundClip="padding-box"
        paddingX={1}
        gap={1}
        onKeyDown={onKeyDown}
        onClick={() => {
          if (!disabled) setOpen(!open);
        }}
        onLayout={setRect}
        onBlur={() => {
          setOpen(false);
        }}
      >
        <Box flexGrow={1} flexShrink={1} gap={1}>
          {selectedOption?.icon !== undefined ? <Text color="textMuted">{selectedOption.icon}</Text> : null}
          <Text
            wrap="truncate"
            color={disabled ? 'textDisabled' : selectedOption !== undefined ? (props.color ?? 'text') : (props.placeholderColor ?? 'placeholder')}
          >
            {selectedOption?.label ?? props.placeholder ?? 'Select…'}
          </Text>
        </Box>
        <Text color={disabled ? 'textDisabled' : isFocused || open ? 'text' : 'textMuted'}>{open ? '▴' : '▾'}</Text>
      </Box>
      {menu}
    </FieldFrame>
  );
}

function scrollThumb(row: number, visible: number, offset: number, total: number): boolean {
  const size = Math.max(1, Math.round((visible * visible) / total));
  const maxOffset = total - visible;
  const top = Math.round(((visible - size) * offset) / Math.max(1, maxOffset));
  return row >= top && row < top + size;
}

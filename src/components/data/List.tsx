import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { KeyEvent, MouseEvent, WheelEvent } from '../../core/events.js';
import type { LayoutRect } from '../../core/events.js';
import { useFocus } from '../../hooks/hooks.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { clamp, scrollIntoView, scrollbarThumb, useControllable } from './internal.js';
import { Timeout } from '../controls/internal.js';

export type ListKey = string | number;

/** What a `renderItem` call knows about the row it draws. */
export interface ListItemState {
  index: number;
  /** The row is in the selection. */
  selected: boolean;
  /** The keyboard cursor is on this row. */
  active: boolean;
  /** The mouse is over this row. */
  hovered: boolean;
  /** The list holds keyboard focus. */
  focused: boolean;
  disabled: boolean;
}

export interface ListProps<T> {
  items: readonly T[];
  /** Draw one row. Default: the item's label in a padded row. */
  renderItem?: ((item: T, state: ListItemState) => ReactNode) | undefined;
  /** Stable key per item. Default: the index. */
  getKey?: ((item: T, index: number) => ListKey) | undefined;
  /** Text of an item, for the default row and type-ahead. Default: `String(item)` (or `item.label`). */
  getLabel?: ((item: T) => string) | undefined;
  /** Rows that cannot be selected or activated. */
  isDisabled?: ((item: T, index: number) => boolean) | undefined;
  /** Visible height in cells. Default: grows to fill its parent (measured), or 10 rows before the first layout. */
  height?: number | undefined;
  /** Height of every row in cells (rows are virtualised, so they share one height). Default 1. */
  itemHeight?: number | undefined;
  width?: number | `${number}%` | undefined;
  /** `single` (selection follows the cursor), `multiple` (Space / click toggles, Shift+click ranges) or `none`. Default `single`. */
  selectionMode?: 'single' | 'multiple' | 'none' | undefined;
  /** Controlled selection (keys). */
  selectedKeys?: readonly ListKey[] | undefined;
  defaultSelectedKeys?: readonly ListKey[] | undefined;
  onSelectionChange?: ((keys: ListKey[]) => void) | undefined;
  /** Controlled cursor index. */
  activeIndex?: number | undefined;
  defaultActiveIndex?: number | undefined;
  onActiveChange?: ((index: number) => void) | undefined;
  /** An item became selected (single) or was toggled on (multiple). */
  onSelect?: ((item: T, index: number) => void) | undefined;
  /** Enter, or a double click, on an item. */
  onActivate?: ((item: T, index: number) => void) | undefined;
  /** Jump to the next item whose label starts with the typed letters. Default true. */
  typeAhead?: boolean | undefined;
  /** Show a scrollbar when the items overflow. Default true. */
  scrollbar?: boolean | undefined;
  /** Shown when `items` is empty. */
  emptyText?: ReactNode | undefined;
  autoFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Colours (theme tokens or literals). */
  color?: ColorValue | undefined;
  bg?: ColorValue | undefined;
  hoverBg?: ColorValue | undefined;
  selectedBg?: ColorValue | undefined;
  selectedColor?: ColorValue | undefined;
  /** Cursor row background while the list is focused (multiple mode, or none). */
  activeBg?: ColorValue | undefined;
  /** The `›` cursor marker. */
  markerColor?: ColorValue | undefined;
  mutedColor?: ColorValue | undefined;
  scrollbarColor?: ColorValue | undefined;
  scrollbarTrackColor?: ColorValue | undefined;
}

function defaultLabel(item: unknown): string {
  if (typeof item === 'string') return item;
  if (typeof item === 'number' || typeof item === 'boolean') return String(item);
  if (item !== null && typeof item === 'object' && 'label' in item) {
    const label = (item).label;
    if (typeof label === 'string') return label;
  }
  return '';
}

const EMPTY: readonly ListKey[] = [];

/**
 * A virtualised, keyboard- and mouse-driven list (a web `listbox`). Only the
 * visible rows are rendered, so 10k+ items stay fast.
 *
 * Keys: ↑ ↓, PgUp / PgDn, Home / End, Space (toggle in `multiple`), Ctrl+A
 * (select all), Enter (activate), letters (type-ahead). Mouse: click selects,
 * Shift+click ranges, double click activates, hover highlights, wheel scrolls.
 */
export function List<T>(props: ListProps<T>): ReactNode {
  const {
    items,
    renderItem,
    getKey,
    getLabel = defaultLabel,
    isDisabled,
    height,
    itemHeight = 1,
    width,
    selectionMode = 'single',
    typeAhead = true,
    scrollbar = true,
    emptyText = 'No items',
    disabled = false,
    color = 'textSecondary',
    bg,
    hoverBg = 'hover',
    selectedBg = 'selection',
    selectedColor = 'selectionText',
    activeBg = 'active',
    markerColor = 'focusRing',
    mutedColor = 'textMuted',
    scrollbarColor = 'textMuted',
    scrollbarTrackColor = 'borderInput',
  } = props;
  const count = items.length;
  const { isFocused, focusProps } = useFocus({
    autoFocus: props.autoFocus,
    disabled,
    tabIndex: props.tabIndex,
    id: props.id,
  });
  const keyOf = (i: number): ListKey => {
    const item = items[i] as T;
    return getKey ? getKey(item, i) : i;
  };
  const isOff = (i: number): boolean => isDisabled?.(items[i] as T, i) ?? false;

  const [active, setActive] = useControllable(props.activeIndex, props.defaultActiveIndex ?? 0, props.onActiveChange);
  const [selected, setSelected] = useControllable<readonly ListKey[]>(
    props.selectedKeys,
    props.defaultSelectedKeys ?? EMPTY,
    props.onSelectionChange as ((keys: readonly ListKey[]) => void) | undefined,
  );
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const [measured, setMeasured] = useState<number | null>(null);
  const viewportCells = height ?? measured ?? Math.min(10, Math.max(1, count)) * itemHeight;
  const viewport = Math.max(1, Math.floor(viewportCells / itemHeight));
  const [top, setTop] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const anchor = useRef<number | null>(null);
  // Double-click and type-ahead windows run on the app clock: each click or
  // key bumps a revision that restarts a keyed <Timeout>, which closes the window.
  const lastClick = useRef(-1);
  const [clickRev, setClickRev] = useState(0);
  const typed = useRef('');
  const [typedRev, setTypedRev] = useState(0);

  const maxTop = Math.max(0, count - viewport);
  const shownTop = clamp(top, 0, maxTop);
  const cursor = count === 0 ? -1 : clamp(active, 0, count - 1);

  // Keep the cursor on screen when the viewport or the data changes.
  useEffect(() => {
    if (cursor >= 0) setTop((t) => scrollIntoView(t, cursor, viewport, count));
  }, [viewport, count, cursor]);

  const select = (i: number, mode: 'replace' | 'toggle' | 'range'): void => {
    if (selectionMode === 'none' || isOff(i)) return;
    const key = keyOf(i);
    if (selectionMode === 'single' || mode === 'replace') {
      if (!(selected.length === 1 && selected[0] === key)) setSelected([key]);
      props.onSelect?.(items[i] as T, i);
      anchor.current = i;
      return;
    }
    if (mode === 'toggle') {
      const on = !selectedSet.has(key);
      setSelected(on ? [...selected, key] : selected.filter((k) => k !== key));
      if (on) props.onSelect?.(items[i] as T, i);
      anchor.current = i;
      return;
    }
    const from = anchor.current ?? i;
    const [a, b] = from < i ? [from, i] : [i, from];
    const keys: ListKey[] = [];
    for (let j = a; j <= b; j++) if (!isOff(j)) keys.push(keyOf(j));
    setSelected(keys);
  };

  const moveTo = (i: number, extend = false): void => {
    if (count === 0) return;
    const next = clamp(i, 0, count - 1);
    setActive(next);
    setTop((t) => scrollIntoView(t, next, viewport, count));
    if (selectionMode === 'single') select(next, 'replace');
    else if (extend && selectionMode === 'multiple') select(next, 'range');
  };

  const onKeyDown = (e: KeyEvent): void => {
    if (count === 0) return;
    const handled = (): void => {
      e.stopPropagation();
      e.preventDefault();
    };
    switch (e.key) {
      case 'up':
        moveTo(cursor - 1, e.shift);
        handled(); return;
      case 'down':
        moveTo(cursor + 1, e.shift);
        handled(); return;
      case 'pageup':
        moveTo(cursor - viewport, e.shift);
        handled(); return;
      case 'pagedown':
        moveTo(cursor + viewport, e.shift);
        handled(); return;
      case 'home':
        moveTo(0, e.shift);
        handled(); return;
      case 'end':
        moveTo(count - 1, e.shift);
        handled(); return;
      case 'enter':
        if (!isOff(cursor)) {
          if (selectionMode === 'single' && !selectedSet.has(keyOf(cursor))) select(cursor, 'replace');
          props.onActivate?.(items[cursor] as T, cursor);
        }
        handled(); return;
      case 'space':
        if (selectionMode === 'multiple') select(cursor, 'toggle');
        else if (selectionMode === 'single') select(cursor, 'replace');
        handled(); return;
      default:
        break;
    }
    if (e.ctrl && e.key === 'a' && selectionMode === 'multiple') {
      const keys: ListKey[] = [];
      for (let j = 0; j < count; j++) if (!isOff(j)) keys.push(keyOf(j));
      setSelected(keys);
      handled();
      return;
    }
    if (typeAhead && e.printable && !e.ctrl && !e.meta && e.text.trim() !== '') {
      const text = typed.current + e.text.toLowerCase();
      typed.current = text;
      setTypedRev((r) => r + 1);
      const start = text.length === 1 ? cursor + 1 : cursor;
      for (let n = 0; n < count; n++) {
        const j = (start + n) % count;
        if (!isOff(j) && getLabel(items[j] as T).toLowerCase().startsWith(text)) {
          moveTo(j);
          break;
        }
      }
      handled();
    }
  };

  const onRowClick = (i: number, e: MouseEvent): void => {
    if (disabled || isOff(i)) return;
    const double = lastClick.current === i;
    lastClick.current = i;
    setClickRev((r) => r + 1);
    setActive(i);
    if (e.shift && selectionMode === 'multiple') select(i, 'range');
    else select(i, selectionMode === 'multiple' ? 'toggle' : 'replace');
    if (double || e.source === 'keyboard') props.onActivate?.(items[i] as T, i);
  };

  const onWheel = (e: WheelEvent): void => {
    if (e.deltaY === 0) return;
    e.stopPropagation();
    setTop((t) => clamp(t + e.deltaY * Math.max(1, Math.floor(viewport / 6)), 0, maxTop));
  };

  const onLayout = (rect: LayoutRect): void => {
    if (height === undefined && rect.height > 0 && rect.height !== measured) setMeasured(rect.height);
  };

  const showBar = scrollbar && count > viewport;
  const thumb = scrollbarThumb(count, viewport, shownTop);
  const rows: ReactNode[] = [];
  const end = Math.min(count, shownTop + viewport);
  for (let i = shownTop; i < end; i++) {
    const item = items[i] as T;
    const off = isOff(i);
    const state: ListItemState = {
      index: i,
      selected: selectedSet.has(keyOf(i)),
      active: i === cursor,
      hovered: hovered === i && !off && !disabled,
      focused: isFocused,
      disabled: off || disabled,
    };
    const rowBg = state.selected ? selectedBg : state.active && isFocused ? activeBg : state.hovered ? hoverBg : undefined;
    const rowColor = state.disabled ? 'textDisabled' : state.selected ? selectedColor : state.active && isFocused ? 'text' : color;
    rows.push(
      <Box
        key={keyOf(i)}
        height={itemHeight}
        flexShrink={0}
        bg={renderItem ? undefined : rowBg}
        color={rowColor}
        onClick={(e) => { onRowClick(i, e); }}
        onMouseEnter={() => { setHovered(i); }}
        onMouseLeave={() => { setHovered((h) => (h === i ? null : h)); }}
      >
        {renderItem ? (
          renderItem(item, state)
        ) : (
          <>
            <Text color={markerColor}>{state.active && isFocused ? '›' : ' '}</Text>
            {selectionMode === 'multiple' ? <Text color={state.selected ? selectedColor : mutedColor}>{state.selected ? ' ✓ ' : ' · '}</Text> : <Text> </Text>}
            <Box flexGrow={1} flexShrink={1} paddingRight={1}>
              <Text wrap="truncate" bold={state.selected}>
                {getLabel(item)}
              </Text>
            </Box>
          </>
        )}
      </Box>,
    );
  }

  return (
    <Box
      {...focusProps}
      flexDirection="row"
      width={width}
      height={height}
      flexGrow={height === undefined ? 1 : 0}
      flexShrink={height === undefined ? 1 : 0}
      overflow="hidden"
      bg={bg}
      onKeyDown={onKeyDown}
      onWheel={onWheel}
      onLayout={onLayout}
    >
      {typedRev > 0 ? <Timeout key={`t${typedRev}`} ms={700} onFire={() => { typed.current = ''; }} /> : null}
      {clickRev > 0 ? <Timeout key={`c${clickRev}`} ms={400} onFire={() => { lastClick.current = -1; }} /> : null}
      <Box flexDirection="column" flexGrow={1} flexShrink={1} overflow="hidden" onMouseLeave={() => { setHovered(null); }}>
        {count === 0 ? (
          typeof emptyText === 'string' ? (
            <Box paddingX={1}>
              <Text color={mutedColor}>{emptyText}</Text>
            </Box>
          ) : (
            emptyText
          )
        ) : (
          rows
        )}
      </Box>
      {showBar ? (
        <Box
          flexDirection="column"
          width={1}
          flexShrink={0}
          onClick={(e) => {
            if (e.source === 'mouse') setTop(clamp(Math.round((e.localY / Math.max(1, viewport * itemHeight - 1)) * maxTop), 0, maxTop));
          }}
        >
          <Text>
            {Array.from({ length: viewport * itemHeight }, (_, y) => {
              const on = y >= thumb.start * itemHeight && y < (thumb.start + thumb.size) * itemHeight;
              return (
                <Text key={y} color={on ? scrollbarColor : scrollbarTrackColor}>
                  {(on ? '┃' : '│') + (y < viewport * itemHeight - 1 ? '\n' : '')}
                </Text>
              );
            })}
          </Text>
        </Box>
      ) : null}
    </Box>
  );
}

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { KeyEvent, LayoutRect, MouseEvent, WheelEvent } from '../../core/events.js';
import { stringWidth } from '../../core/width.js';
import { useFocus } from '../../hooks/hooks.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { clamp, scrollIntoView, scrollbarThumb, useControllable } from './internal.js';
import { Timeout } from '../controls/internal.js';

export type TableKey = string | number;
export type SortDirection = 'asc' | 'desc';

export interface TableSort {
  key: string;
  direction: SortDirection;
}

export interface TableColumn<T> {
  /** Column id; also the property read from each row when there is no `accessor`. */
  key: string;
  /** Header label (shown uppercase, like YBZ table headers). */
  header: string;
  /** Read the cell value. Default: `row[key]`. */
  accessor?: ((row: T) => unknown) | undefined;
  /** Fixed width in cells. */
  width?: number | undefined;
  /** Share of the remaining width (flex-grow). Default 1 when `width` is not set. */
  flex?: number | undefined;
  minWidth?: number | undefined;
  /** Default: `right` for numbers, else `left`. */
  align?: 'left' | 'center' | 'right' | undefined;
  /** Custom cell content. */
  render?: ((value: unknown, row: T, index: number) => ReactNode) | undefined;
  /** Text of the cell (default: `String(value)`, numbers with thousands separators). */
  format?: ((value: unknown, row: T) => string) | undefined;
  /** Click the header (or press `s` on it) to sort. Default false. */
  sortable?: boolean | undefined;
  /** Custom comparator for sorting. */
  compare?: ((a: T, b: T) => number) | undefined;
  /** Cell text colour. */
  color?: ColorValue | undefined;
}

export interface TableProps<T> {
  columns: readonly TableColumn<T>[];
  data: readonly T[];
  /** Stable row key. Default: the index in `data`. */
  getRowKey?: ((row: T, index: number) => TableKey) | undefined;
  /** Total height in cells (header and divider included). Default: fills the parent. */
  height?: number | undefined;
  width?: number | `${number}%` | undefined;
  selectionMode?: 'single' | 'multiple' | 'none' | undefined;
  selectedKeys?: readonly TableKey[] | undefined;
  defaultSelectedKeys?: readonly TableKey[] | undefined;
  onSelectionChange?: ((keys: TableKey[]) => void) | undefined;
  /** Enter or double click on a row. */
  onRowActivate?: ((row: T, index: number) => void) | undefined;
  /** Controlled sort. `null` = unsorted. */
  sort?: TableSort | null | undefined;
  defaultSort?: TableSort | null | undefined;
  onSortChange?: ((sort: TableSort | null) => void) | undefined;
  /** Do not sort `data` internally (sort it yourself in `onSortChange`). */
  manualSort?: boolean | undefined;
  /** Alternate row shading. Default false (YBZ tables use none). */
  zebra?: boolean | undefined;
  /** Gap between columns in cells. Default 2. */
  columnGap?: number | undefined;
  /** Shown when `data` is empty. */
  emptyState?: ReactNode | undefined;
  scrollbar?: boolean | undefined;
  autoFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  color?: ColorValue | undefined;
  bg?: ColorValue | undefined;
  headerColor?: ColorValue | undefined;
  /** The header's active column while the table is focused (keyboard sort target). */
  headerActiveColor?: ColorValue | undefined;
  dividerColor?: ColorValue | undefined;
  hoverBg?: ColorValue | undefined;
  selectedBg?: ColorValue | undefined;
  selectedColor?: ColorValue | undefined;
  activeBg?: ColorValue | undefined;
  zebraBg?: ColorValue | undefined;
  markerColor?: ColorValue | undefined;
  scrollbarColor?: ColorValue | undefined;
  scrollbarTrackColor?: ColorValue | undefined;
}

const EMPTY: readonly TableKey[] = [];

function readCell<T>(col: TableColumn<T>, row: T): unknown {
  if (col.accessor) return col.accessor(row);
  if (row !== null && typeof row === 'object') return (row as Record<string, unknown>)[col.key];
  return undefined;
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(value);
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return JSON.stringify(value);
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return cellText(a).localeCompare(cellText(b), undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * A data table with a sticky header, sortable columns, row selection and a
 * virtualised, scrolling body.
 *
 * Keys: ↑ ↓ PgUp PgDn Home End move the row cursor (Shift extends in
 * `multiple`), Space toggles, Enter activates, ← → pick a header column and
 * `s` sorts by it (asc, desc, off). Mouse: click a header to sort, click a
 * row to select, double click activates, wheel scrolls.
 */
export function Table<T>(props: TableProps<T>): ReactNode {
  const {
    columns,
    data,
    getRowKey,
    height,
    width,
    selectionMode = 'single',
    zebra = false,
    columnGap = 2,
    scrollbar = true,
    disabled = false,
    manualSort = false,
    color = 'textSecondary',
    bg,
    headerColor = 'textMuted',
    headerActiveColor = 'text',
    dividerColor = 'borderInput',
    hoverBg = 'hover',
    selectedBg = 'selection',
    selectedColor = 'selectionText',
    activeBg = 'active',
    zebraBg = 'card',
    markerColor = 'focusRing',
    scrollbarColor = 'textMuted',
    scrollbarTrackColor = 'borderInput',
  } = props;
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const [sort, setSort] = useControllable<TableSort | null>(props.sort, props.defaultSort ?? null, props.onSortChange);
  const [selected, setSelected] = useControllable<readonly TableKey[]>(
    props.selectedKeys,
    props.defaultSelectedKeys ?? EMPTY,
    props.onSelectionChange as ((keys: readonly TableKey[]) => void) | undefined,
  );
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  // Row order after sorting: indices into `data`.
  const order = useMemo(() => {
    const idx = data.map((_, i) => i);
    if (!sort || manualSort) return idx;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return idx;
    const sign = sort.direction === 'asc' ? 1 : -1;
    const cmp = col.compare;
    idx.sort((a, b) => {
      const ra = data[a] as T;
      const rb = data[b] as T;
      const r = cmp ? cmp(ra, rb) : compareValues(readCell(col, ra), readCell(col, rb));
      return r * sign || a - b;
    });
    return idx;
  }, [data, columns, sort, manualSort]);

  const count = order.length;
  const keyAt = (pos: number): TableKey => {
    const i = order[pos] as number;
    return getRowKey ? getRowKey(data[i] as T, i) : i;
  };

  const [measured, setMeasured] = useState<number | null>(null);
  const totalHeight = height ?? measured ?? Math.min(10, Math.max(1, count)) + 2;
  const viewport = Math.max(1, totalHeight - 2);
  const [cursor, setCursor] = useState(0);
  const [top, setTop] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [headerCol, setHeaderCol] = useState(() => Math.max(0, columns.findIndex((c) => c.sortable)));
  const anchor = useRef<number | null>(null);
  // The double-click window runs on the app clock (a keyed <Timeout> closes it).
  const lastClick = useRef(-1);
  const [clickRev, setClickRev] = useState(0);
  const maxTop = Math.max(0, count - viewport);
  const shownTop = clamp(top, 0, maxTop);
  const cur = count === 0 ? -1 : clamp(cursor, 0, count - 1);

  useEffect(() => {
    if (cur >= 0) setTop((t) => scrollIntoView(t, cur, viewport, count));
  }, [viewport, count, cur]);

  const select = (pos: number, mode: 'replace' | 'toggle' | 'range'): void => {
    if (selectionMode === 'none') return;
    const key = keyAt(pos);
    if (selectionMode === 'single' || mode === 'replace') {
      if (!(selected.length === 1 && selected[0] === key)) setSelected([key]);
      anchor.current = pos;
    } else if (mode === 'toggle') {
      setSelected(selectedSet.has(key) ? selected.filter((k) => k !== key) : [...selected, key]);
      anchor.current = pos;
    } else {
      const from = anchor.current ?? pos;
      const [a, b] = from < pos ? [from, pos] : [pos, from];
      const keys: TableKey[] = [];
      for (let j = a; j <= b; j++) keys.push(keyAt(j));
      setSelected(keys);
    }
  };

  const moveTo = (pos: number, extend: boolean): void => {
    if (count === 0) return;
    const next = clamp(pos, 0, count - 1);
    setCursor(next);
    setTop((t) => scrollIntoView(t, next, viewport, count));
    if (selectionMode === 'single') select(next, 'replace');
    else if (extend && selectionMode === 'multiple') select(next, 'range');
  };

  const toggleSort = (colIndex: number): void => {
    const col = columns[colIndex];
    if (!col?.sortable) return;
    if (sort?.key !== col.key) setSort({ key: col.key, direction: 'asc' });
    else if (sort.direction === 'asc') setSort({ key: col.key, direction: 'desc' });
    else setSort(null);
  };

  const activate = (pos: number): void => {
    const i = order[pos];
    if (i !== undefined) props.onRowActivate?.(data[i] as T, i);
  };

  const onKeyDown = (e: KeyEvent): void => {
    const handled = (): void => {
      e.stopPropagation();
      e.preventDefault();
    };
    switch (e.key) {
      case 'up': moveTo(cur - 1, e.shift); handled(); return;
      case 'down': moveTo(cur + 1, e.shift); handled(); return;
      case 'pageup': moveTo(cur - viewport, e.shift); handled(); return;
      case 'pagedown': moveTo(cur + viewport, e.shift); handled(); return;
      case 'home': moveTo(0, e.shift); handled(); return;
      case 'end': moveTo(count - 1, e.shift); handled(); return;
      case 'left':
        setHeaderCol((c) => clamp(c - 1, 0, columns.length - 1));
        handled(); return;
      case 'right':
        setHeaderCol((c) => clamp(c + 1, 0, columns.length - 1));
        handled(); return;
      case 's':
        if (e.ctrl || e.meta) return;
        toggleSort(headerCol);
        handled(); return;
      case 'enter':
        if (cur >= 0) {
          if (selectionMode === 'single') select(cur, 'replace');
          activate(cur);
        }
        handled(); return;
      case 'space':
        if (cur >= 0) select(cur, selectionMode === 'multiple' ? 'toggle' : 'replace');
        handled(); return;
      default:
        if (e.ctrl && e.key === 'a' && selectionMode === 'multiple') {
          setSelected(order.map((_, p) => keyAt(p)));
          handled();
        }
    }
  };

  const onRowClick = (pos: number, e: MouseEvent): void => {
    if (disabled) return;
    const double = lastClick.current === pos;
    lastClick.current = pos;
    setClickRev((r) => r + 1);
    setCursor(pos);
    if (e.shift && selectionMode === 'multiple') select(pos, 'range');
    else select(pos, selectionMode === 'multiple' ? 'toggle' : 'replace');
    if (double) activate(pos);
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
  const alignOf = (col: TableColumn<T>, sample: unknown): 'left' | 'center' | 'right' => col.align ?? (typeof sample === 'number' ? 'right' : 'left');
  const firstRow = data[order[0] ?? -1];
  const aligns = columns.map((c) => alignOf(c, firstRow === undefined ? undefined : readCell(c, firstRow)));

  // Fixed columns never truncate their header (or its sort arrow).
  const widthOf = (col: TableColumn<T>): number | undefined =>
    col.width === undefined ? undefined : Math.max(col.width, stringWidth(col.header) + (col.sortable ? 2 : 0));
  const cellBox = (col: TableColumn<T>, i: number, content: ReactNode): ReactNode => (
    <Box
      key={col.key}
      width={widthOf(col)}
      minWidth={col.minWidth}
      flexGrow={col.width === undefined ? (col.flex ?? 1) : 0}
      flexShrink={col.width === undefined ? 1 : 0}
      flexBasis={col.width === undefined ? 0 : undefined}
      marginLeft={i === 0 ? 0 : columnGap}
      justifyContent={aligns[i] === 'right' ? 'flex-end' : aligns[i] === 'center' ? 'center' : 'flex-start'}
      overflow="hidden"
    >
      {content}
    </Box>
  );

  const header = (
    <Box flexShrink={0} paddingLeft={2} paddingRight={showBar ? 2 : 1}>
      {columns.map((col, i) => {
        const sorted = sort?.key === col.key;
        const isActiveHeader = isFocused && i === headerCol && columns.some((c) => c.sortable);
        const arrow = sorted ? (sort.direction === 'asc' ? ' ▲' : ' ▼') : '';
        return cellBox(
          col,
          i,
          <Box onClick={col.sortable ? () => { toggleSort(i); setHeaderCol(i); } : undefined}>
            <Text wrap="truncate" bold={sorted || isActiveHeader} underline={isActiveHeader} color={sorted || isActiveHeader ? headerActiveColor : headerColor}>
              {col.header.toUpperCase()}
              {arrow}
            </Text>
          </Box>,
        );
      })}
    </Box>
  );

  const rows: ReactNode[] = [];
  const end = Math.min(count, shownTop + viewport);
  for (let pos = shownTop; pos < end; pos++) {
    const i = order[pos] as number;
    const row = data[i] as T;
    const isSel = selectedSet.has(keyAt(pos));
    const isActive = pos === cur && isFocused;
    const isHover = hovered === pos && !disabled;
    const rowBg = isSel
      ? selectedBg
      : isActive
        ? activeBg
        : isHover
          ? hoverBg
          : zebra && pos % 2 === 1
            ? zebraBg
            : undefined;
    rows.push(
      <Box
        key={keyAt(pos)}
        height={1}
        flexShrink={0}
        bg={rowBg}
        color={isSel ? selectedColor : isActive ? 'text' : color}
        onClick={(e) => { onRowClick(pos, e); }}
        onMouseEnter={() => { setHovered(pos); }}
        onMouseLeave={() => { setHovered((h) => (h === pos ? null : h)); }}
      >
        <Text color={markerColor}>{isActive ? '› ' : '  '}</Text>
        <Box flexGrow={1} flexShrink={1} paddingRight={1}>
          {columns.map((col, ci) => {
            const value = readCell(col, row);
            const content = col.render ? (
              col.render(value, row, i)
            ) : (
              <Text wrap="truncate" color={col.color} bold={isSel && ci === 0}>
                {col.format ? col.format(value, row) : cellText(value)}
              </Text>
            );
            return cellBox(col, ci, content);
          })}
        </Box>
      </Box>,
    );
  }

  return (
    <Box
      {...focusProps}
      flexDirection="column"
      width={width}
      height={height}
      flexGrow={height === undefined ? 1 : 0}
      flexShrink={height === undefined ? 1 : 0}
      overflow="hidden"
      bg={bg}
      onKeyDown={onKeyDown}
      onLayout={onLayout}
    >
      {clickRev > 0 ? <Timeout key={clickRev} ms={400} onFire={() => { lastClick.current = -1; }} /> : null}
      {header}
      <Box flexShrink={0} height={1} borderStyle="single" borderColor={dividerColor} borderBottom={false} borderLeft={false} borderRight={false} />
      <Box flexDirection="row" flexGrow={1} flexShrink={1} overflow="hidden" onWheel={onWheel}>
        <Box flexDirection="column" flexGrow={1} flexShrink={1} overflow="hidden" onMouseLeave={() => { setHovered(null); }}>
          {count === 0 ? (
            props.emptyState ?? (
              <Box paddingX={2}>
                <Text color="textMuted">No rows</Text>
              </Box>
            )
          ) : (
            rows
          )}
        </Box>
        {showBar ? (
          <Box
            width={1}
            flexShrink={0}
            onClick={(e) => {
              if (e.source === 'mouse') setTop(clamp(Math.round((e.localY / Math.max(1, viewport - 1)) * maxTop), 0, maxTop));
            }}
          >
            <Text>
              {Array.from({ length: viewport }, (_, y) => {
                const on = y >= thumb.start && y < thumb.start + thumb.size;
                return (
                  <Text key={y} color={on ? scrollbarColor : scrollbarTrackColor}>
                    {(on ? '┃' : '│') + (y < viewport - 1 ? '\n' : '')}
                  </Text>
                );
              })}
            </Text>
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}

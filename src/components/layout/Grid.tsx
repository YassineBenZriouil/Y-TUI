import { Children, useState, type ReactNode } from 'react';
import type { LayoutRect } from '../../core/events.js';
import type { AlignItemsValue } from '../../core/styles.js';
import { Box, type BoxProps } from '../../primitives/Box.js';

/** A column track: a width in cells, a fraction of the free space (`'1fr'`, `'2fr'`) or `'auto'` (content width). */
export type GridTrack = number | `${number}fr` | 'auto';

/** Props of `<Grid>`. */
export interface GridProps extends Omit<BoxProps, 'flexDirection' | 'flexWrap'> {
  /** A column count (equal `1fr` columns) or a template, for example `['1fr', '2fr', 20]`. Default 1. */
  columns?: number | readonly GridTrack[] | undefined;
  /** Pick the column count from the measured width: as many columns of at least this many cells as fit. Overrides a numeric `columns`. */
  minItemWidth?: number | undefined;
  /** Gap between rows and columns. */
  gap?: number | undefined;
  rowGap?: number | undefined;
  columnGap?: number | undefined;
  /** Vertical alignment of the cells in a row (default `stretch`: equal-height cells). */
  alignItems?: AlignItemsValue | undefined;
}

function tracksOf(columns: number | readonly GridTrack[] | undefined, auto: number | undefined): readonly GridTrack[] {
  if (auto !== undefined) return new Array<GridTrack>(auto).fill('1fr');
  if (Array.isArray(columns)) return columns.length > 0 ? (columns as readonly GridTrack[]) : ['1fr'];
  const n = typeof columns === 'number' ? Math.max(1, Math.floor(columns)) : 1;
  return new Array<GridTrack>(n).fill('1fr');
}

function cellProps(track: GridTrack): BoxProps {
  if (typeof track === 'number') return { width: track, flexShrink: 0 };
  if (track === 'auto') return { flexShrink: 0 };
  const fr = Number.parseFloat(track);
  return { flexGrow: Number.isFinite(fr) && fr > 0 ? fr : 1, flexBasis: 0, flexShrink: 1, minWidth: 0 };
}

/**
 * A grid of columns. Children fill it left to right, top to bottom.
 *
 * ```tsx
 * <Grid columns={['1fr', '2fr', 20]} gap={1}>…</Grid>
 * <Grid minItemWidth={24} gap={1}>{cards}</Grid>
 * ```
 */
export function Grid({ columns, minItemWidth, gap, rowGap, columnGap, alignItems = 'stretch', children, onLayout, ...rest }: GridProps): ReactNode {
  const [width, setWidth] = useState<number | null>(null);
  const colGap = columnGap ?? gap ?? 0;
  const auto = minItemWidth === undefined ? undefined : width === null ? 1 : Math.max(1, Math.floor((width + colGap) / (Math.max(1, minItemWidth) + colGap)));
  const tracks = tracksOf(columns, auto);
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += tracks.length) rows.push(items.slice(i, i + tracks.length));

  return (
    <Box
      flexDirection="column"
      rowGap={rowGap ?? gap}
      {...rest}
      onLayout={(rect: LayoutRect) => {
        setWidth((w) => (w === rect.width ? w : rect.width));
        onLayout?.(rect);
      }}
    >
      {rows.map((row, r) => (
        <Box key={r} flexDirection="row" columnGap={colGap} alignItems={alignItems} flexShrink={0}>
          {tracks.map((track, c) => (
            <Box key={c} flexDirection="column" {...cellProps(track)}>
              {row[c] ?? null}
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );
}

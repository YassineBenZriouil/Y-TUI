import { useState, type ReactNode } from 'react';
import type { KeyEvent, MouseEvent, WheelEvent } from '../../core/events.js';
import { useFocus } from '../../hooks/hooks.js';
import { Box, type BoxProps } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

/** Props of `<ScrollView>`. Layout props (`height`, `flexGrow`, borders, …) apply to the outer box. */
export interface ScrollViewProps extends Omit<BoxProps, 'scrollTop' | 'scrollLeft' | 'flexDirection' | 'onWheel' | 'onKeyDown' | 'focusable'> {
  /** Controlled scroll offset in rows. */
  scrollTop?: number | undefined;
  /** Initial offset when uncontrolled. */
  defaultScrollTop?: number | undefined;
  /** Called with the new offset when the user scrolls. */
  onScroll?: ((scrollTop: number) => void) | undefined;
  /** Show the scrollbar when the content overflows (default true). */
  scrollbar?: boolean | undefined;
  /** Rows per wheel notch (default 2). */
  wheelStep?: number | undefined;
  /** Take keyboard focus with Tab (default true). Arrow keys, Page Up/Down, Home and End scroll while focused. */
  focusable?: boolean | undefined;
  /** Scrollbar thumb. Default `textMuted`. */
  thumbColor?: ColorValue | undefined;
  /** Thumb while focused. Default `focusRing`. */
  focusThumbColor?: ColorValue | undefined;
  /** Scrollbar track. Default `borderInput`. */
  trackColor?: ColorValue | undefined;
}

/**
 * A vertically scrolling area: wheel, keyboard (when focused) and a clickable
 * scrollbar. Give it a height (`height`, `flexGrow` or `maxHeight`).
 */
export function ScrollView(props: ScrollViewProps): ReactNode {
  const {
    children,
    scrollTop,
    defaultScrollTop = 0,
    onScroll,
    scrollbar = true,
    wheelStep = 2,
    focusable = true,
    thumbColor,
    focusThumbColor,
    trackColor,
    autoFocus,
    tabIndex,
    id,
    disabled,
    ...rest
  } = props;
  const { isFocused, focusProps } = useFocus({ autoFocus, tabIndex, id, disabled: disabled === true || !focusable });
  const [inner, setInner] = useState(defaultScrollTop);
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const maxTop = Math.max(0, contentH - viewH);
  const top = Math.min(maxTop, Math.max(0, Math.round(scrollTop ?? inner)));
  const overflowing = contentH > viewH && viewH > 0;

  const scrollTo = (next: number): boolean => {
    const clamped = Math.min(maxTop, Math.max(0, Math.round(next)));
    if (clamped === top) return false;
    if (scrollTop === undefined) setInner(clamped);
    onScroll?.(clamped);
    return true;
  };

  const onWheel = (e: WheelEvent): void => {
    if (e.deltaY !== 0 && scrollTo(top + e.deltaY * wheelStep)) e.stopPropagation();
  };

  const onKeyDown = (e: KeyEvent): void => {
    if (e.defaultPrevented) return;
    const page = Math.max(1, viewH - 1);
    const next: Record<string, number> = { up: top - 1, down: top + 1, pageup: top - page, pagedown: top + page, home: 0, end: maxTop };
    const to = next[e.key];
    if (to === undefined || e.ctrl || e.meta) return;
    scrollTo(to);
    e.preventDefault();
    e.stopPropagation();
  };

  const thumb = overflowing ? Math.max(1, Math.round((viewH * viewH) / contentH)) : viewH;
  const thumbAt = overflowing && maxTop > 0 ? Math.round(((viewH - thumb) * top) / maxTop) : 0;
  const onTrackClick = (e: MouseEvent): void => {
    e.stopPropagation();
    if (viewH <= 1) return;
    scrollTo(Math.round((e.localY / (viewH - 1)) * maxTop));
  };

  return (
    <Box overflow="hidden" {...rest} {...(focusable ? focusProps : {})} flexDirection="row" onWheel={onWheel} onKeyDown={onKeyDown}>
      <Box
        flexGrow={1}
        flexShrink={1}
        flexDirection="column"
        overflow="hidden"
        scrollTop={top}
        onLayout={(r) => {
          setViewH((h) => (h === r.height ? h : r.height));
        }}
      >
        <Box
          flexDirection="column"
          flexShrink={0}
          onLayout={(r) => {
            setContentH((h) => (h === r.height ? h : r.height));
          }}
        >
          {children}
        </Box>
      </Box>
      {scrollbar && overflowing ? (
        <Box width={1} flexShrink={0} flexDirection="column" onClick={onTrackClick}>
          <Text>
            {Array.from({ length: viewH }, (_, i) => {
              const on = i >= thumbAt && i < thumbAt + thumb;
              return (
                <Text key={i} color={on ? (isFocused ? (focusThumbColor ?? 'focusRing') : (thumbColor ?? 'textMuted')) : (trackColor ?? 'borderInput')}>
                  {(on ? '┃' : '│') + (i < viewH - 1 ? '\n' : '')}
                </Text>
              );
            })}
          </Text>
        </Box>
      ) : null}
    </Box>
  );
}

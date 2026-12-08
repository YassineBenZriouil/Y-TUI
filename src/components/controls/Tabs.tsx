import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { KeyEvent } from '../../core/events.js';
import { edgeEnabled, nextEnabled, useControllableState } from './internal.js';

export interface TabItem<V extends string = string> {
  value: V;
  label: string;
  /** Panel shown while this tab is selected. */
  content?: ReactNode;
  /** A glyph before the label. */
  icon?: string | undefined;
  /** A small count or note after the label (`3`, `new`). */
  badge?: string | number | undefined;
  disabled?: boolean | undefined;
}

export interface TabsProps<V extends string = string> {
  items: readonly TabItem<V>[];
  value?: V | undefined;
  defaultValue?: V | undefined;
  onChange?: ((value: V) => void) | undefined;
  /** `pills` (default): pills on the page. `segmented`: pills inside a rounded track. Never an underline (YBZ). */
  variant?: 'pills' | 'segmented' | undefined;
  /** Rows between the tab list and the panel. Default 1. */
  gap?: number | undefined;
  /** Share the width equally between the tabs. */
  fullWidth?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Selected pill (`selection`); inverted to `primary` while the list is focused. */
  pillColor?: ColorValue | undefined;
  pillTextColor?: ColorValue | undefined;
  /** Selected pill while the control has focus (`primary`). */
  focusPillColor?: ColorValue | undefined;
  /** Selected label while the control has focus (`primaryText`). */
  focusPillTextColor?: ColorValue | undefined;
  /** Unselected label (`textMuted`). */
  color?: ColorValue | undefined;
  /** Track ground and edge for `segmented`. */
  trackColor?: ColorValue | undefined;
  borderColor?: ColorValue | undefined;
  focusColor?: ColorValue | undefined;
  /** Extra content at the right end of the tab list. */
  listRight?: ReactNode;
  /** Panel container props. */
  panelPaddingX?: number | undefined;
  flexGrow?: number | undefined;
}

/**
 * Tabs: a tab list and the selected tab's panel. The list is one Tab stop;
 * Left/Right (Home/End) switch tabs, a click picks one, Tab moves on into the
 * panel.
 *
 * ```tsx
 * <Tabs items={[{ value: 'a', label: 'Overview', content: <Overview /> }, { value: 'b', label: 'Logs', badge: 3, content: <Logs /> }]} />
 * ```
 */
export function Tabs<V extends string = string>(props: TabsProps<V>): ReactNode {
  const { items, variant = 'pills', gap = 1, fullWidth = false } = props;
  const theme = useTheme();
  const opts = items.map((t) => ({ ...t, disabled: t.disabled ?? false }));
  const first = items[edgeEnabled(opts, false)]?.value;
  const [value, setValue] = useControllableState<V | undefined>(props.value, props.defaultValue ?? first, props.onChange as ((v: V | undefined) => void) | undefined);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, tabIndex: props.tabIndex, id: props.id });
  const [hover, setHover] = useState(-1);
  const selected = items.findIndex((t) => t.value === value);
  const current = items[selected];

  const pick = (i: number): void => {
    const t = opts[i];
    if (t === undefined || t.disabled) return;
    setValue(t.value);
  };
  const onKeyDown = (e: KeyEvent): void => {
    const from = selected >= 0 ? selected : 0;
    let i: number | undefined;
    if (e.key === 'left') i = nextEnabled(opts, from, -1);
    else if (e.key === 'right') i = nextEnabled(opts, from, 1);
    else if (e.key === 'home') i = edgeEnabled(opts, false);
    else if (e.key === 'end') i = edgeEnabled(opts, true);
    if (i === undefined) return;
    pick(i);
    e.stopPropagation();
    e.preventDefault();
  };

  const track =
    variant === 'segmented'
      ? {
          borderStyle: theme.borderStyle,
          borderColor: isFocused ? (props.focusColor ?? 'focusRing') : (props.borderColor ?? 'borderInput'),
          bg: props.trackColor ?? 'surface',
          backgroundClip: 'padding-box' as const,
        }
      : { gap: 1 };

  return (
    <Box flexDirection="column" gap={gap} {...(props.flexGrow !== undefined ? { flexGrow: props.flexGrow } : {})}>
      <Box alignItems="center" flexShrink={0} gap={2}>
        <Box {...focusProps} {...track} flexShrink={0} {...(fullWidth ? { flexGrow: 1 } : {})} onKeyDown={onKeyDown}>
          {opts.map((t, i) => {
            const on = i === selected;
            const fg: ColorValue = t.disabled
              ? 'textDisabled'
              : on
                ? isFocused
                  ? (props.focusPillTextColor ?? 'primaryText')
                  : (props.pillTextColor ?? 'selectionText')
                : hover === i
                  ? 'textSecondary'
                  : (props.color ?? 'textMuted');
            return (
              <Box
                key={t.value}
                bg={on ? (isFocused ? (props.focusPillColor ?? 'primary') : (props.pillColor ?? 'selection')) : undefined}
                paddingX={2}
                justifyContent="center"
                {...(fullWidth ? { flexGrow: 1, flexBasis: 0 } : {})}
                onMouseEnter={() => {
                  setHover(i);
                }}
                onMouseLeave={() => {
                  setHover(-1);
                }}
                onMouseDown={() => {
                  pick(i);
                }}
              >
                <Text color={fg} bold={on} wrap="truncate">
                  {t.icon !== undefined ? `${t.icon} ` : ''}
                  {t.label}
                  {t.badge !== undefined ? <Text color={on ? fg : 'textGhost'} bold={false}>{` ${t.badge}`}</Text> : null}
                </Text>
              </Box>
            );
          })}
        </Box>
        {props.listRight !== undefined ? <Box flexGrow={1} justifyContent="flex-end">{props.listRight}</Box> : null}
      </Box>
      {current?.content !== undefined ? (
        <Box flexDirection="column" flexGrow={1} paddingX={props.panelPaddingX ?? 0}>
          {typeof current.content === 'string' ? <Text>{current.content}</Text> : current.content}
        </Box>
      ) : null}
    </Box>
  );
}

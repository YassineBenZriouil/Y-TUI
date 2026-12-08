import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus } from '../../hooks/hooks.js';
import { useTheme } from '../../theme/ThemeProvider.js';
import type { ColorValue } from '../../theme/theme.js';
import type { KeyEvent } from '../../core/events.js';
import { edgeEnabled, nextEnabled, normalizeOptions, useControllableState, type ChoiceOption } from './internal.js';

export interface SegmentedControlProps<V extends string = string> {
  /** Options: strings, or `{ value, label?, icon?, disabled? }`. One or two words each. */
  options: readonly ChoiceOption<V>[];
  value?: V | undefined;
  defaultValue?: V | undefined;
  onChange?: ((value: V) => void) | undefined;
  /** `md` (default) has a rounded track; `sm` is one row without a track edge. */
  size?: 'sm' | 'md' | undefined;
  /** Share the container width equally between the options. */
  fullWidth?: boolean | undefined;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Track ground (`surface`). */
  bg?: ColorValue | undefined;
  /** Track edge (`borderInput`). */
  borderColor?: ColorValue | undefined;
  /** Track edge while focused (`focusRing`). */
  focusColor?: ColorValue | undefined;
  /** Selected pill (`selection`); inverted to `primary` while focused. */
  pillColor?: ColorValue | undefined;
  /** Selected label (`selectionText`). */
  pillTextColor?: ColorValue | undefined;
  /** Selected pill while the control has focus (`primary`). */
  focusPillColor?: ColorValue | undefined;
  /** Selected label while the control has focus (`primaryText`). */
  focusPillTextColor?: ColorValue | undefined;
  /** Unselected label (`textMuted`). */
  color?: ColorValue | undefined;
}

/**
 * A segmented control: mutually exclusive modes in a track, the chosen one on
 * a pill. One Tab stop; Left/Right (and Home/End) select, a click picks.
 *
 * ```tsx
 * <SegmentedControl options={['Dark', 'Light', 'Auto']} value={mode} onChange={setMode} />
 * ```
 */
export function SegmentedControl<V extends string = string>(props: SegmentedControlProps<V>): ReactNode {
  const { size = 'md', fullWidth = false, disabled = false } = props;
  const theme = useTheme();
  const options = normalizeOptions(props.options);
  const first = options[edgeEnabled(options, false)]?.value;
  const [value, setValue] = useControllableState<V | undefined>(props.value, props.defaultValue ?? first, props.onChange as ((v: V | undefined) => void) | undefined);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const [hover, setHover] = useState(-1);
  const selected = options.findIndex((o) => o.value === value);

  const pick = (i: number): void => {
    const o = options[i];
    if (o === undefined || o.disabled || disabled) return;
    setValue(o.value);
  };
  const onKeyDown = (e: KeyEvent): void => {
    if (disabled) return;
    const from = selected >= 0 ? selected : 0;
    let i: number | undefined;
    if (e.key === 'left' || e.key === 'up') i = nextEnabled(options, from, -1);
    else if (e.key === 'right' || e.key === 'down') i = nextEnabled(options, from, 1);
    else if (e.key === 'home') i = edgeEnabled(options, false);
    else if (e.key === 'end') i = edgeEnabled(options, true);
    if (i === undefined) return;
    pick(i);
    e.stopPropagation();
    e.preventDefault();
  };

  const track =
    size === 'md'
      ? {
          borderStyle: theme.borderStyle,
          borderColor: isFocused ? (props.focusColor ?? 'focusRing') : (props.borderColor ?? 'borderInput'),
          bg: props.bg ?? 'surface',
          backgroundClip: 'padding-box' as const,
        }
      : {};
  return (
    <Box
      {...focusProps}
      {...track}
      {...(fullWidth ? { alignSelf: 'stretch' as const } : { alignSelf: 'flex-start' as const })}
      flexShrink={0}
      onKeyDown={onKeyDown}
    >
      {options.map((o, i) => {
        const on = i === selected;
        const off = disabled || o.disabled;
        const fg: ColorValue = off
          ? 'textDisabled'
          : on
            ? isFocused
              ? (props.focusPillTextColor ?? 'primaryText')
              : (props.pillTextColor ?? 'selectionText')
            : hover === i
              ? 'textSecondary'
              : (props.color ?? 'textMuted');
        const pill: ColorValue | undefined = on ? (isFocused && !off ? (props.focusPillColor ?? 'primary') : (props.pillColor ?? 'selection')) : undefined;
        return (
          <Box
            key={o.value}
            bg={pill}
            paddingX={size === 'sm' ? 1 : 2}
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
              {o.icon !== undefined ? `${o.icon} ` : ''}
              {o.label}
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}

import { useState, type ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus } from '../../hooks/hooks.js';
import type { ColorValue } from '../../theme/theme.js';
import type { KeyEvent } from '../../core/events.js';
import { edgeEnabled, nextEnabled, normalizeOptions, useControllableState, type ChoiceOption } from './internal.js';
import { ChoiceLabel, Mark } from './choice.js';
import { hasError } from './field.js';

export interface RadioGroupProps<V extends string = string> {
  /** Options: strings, or `{ value, label?, description?, disabled? }`. */
  options: readonly ChoiceOption<V>[];
  value?: V | undefined;
  defaultValue?: V | undefined;
  onChange?: ((value: V) => void) | undefined;
  /** Group label (uppercased, muted). */
  label?: ReactNode;
  /** Stack options vertically (default) or in a row. */
  direction?: 'column' | 'row' | undefined;
  /** Space between options. Default 0 in a column, 3 in a row. */
  gap?: number | undefined;
  error?: ReactNode;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  color?: ColorValue | undefined;
  /** Edge of an empty circle (`textMuted`). */
  circleColor?: ColorValue | undefined;
  /** Fill of the chosen circle (`primary`). */
  checkedColor?: ColorValue | undefined;
  /** Dot colour (`primaryText`). */
  markColor?: ColorValue | undefined;
  focusColor?: ColorValue | undefined;
  /** Error message colour (`dangerText`). */
  errorTextColor?: ColorValue | undefined;
  focusBg?: ColorValue | undefined;
  labelColor?: ColorValue | undefined;
}

/**
 * A group of radio buttons; one Tab stop. Arrow keys move and select (as on
 * the web), Home/End jump, a click picks an option.
 *
 * ```tsx
 * <RadioGroup label="Plan" options={['Free', 'Pro', 'Team']} value={plan} onChange={setPlan} />
 * ```
 */
export function RadioGroup<V extends string = string>(props: RadioGroupProps<V>): ReactNode {
  const { label, direction = 'column', error, disabled = false } = props;
  const options = normalizeOptions(props.options);
  const [value, setValue] = useControllableState<V | undefined>(props.value, props.defaultValue, props.onChange as ((v: V | undefined) => void) | undefined);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const [hover, setHover] = useState(-1);
  const selected = options.findIndex((o) => o.value === value);
  const [cursorState, setCursor] = useState<number | null>(null);
  const cursor = cursorState ?? (selected >= 0 ? selected : edgeEnabled(options, false));
  const err = hasError(error);

  const pick = (i: number): void => {
    const o = options[i];
    if (o === undefined || o.disabled || disabled) return;
    setCursor(i);
    setValue(o.value);
  };

  const onKeyDown = (e: KeyEvent): void => {
    if (disabled || options.length === 0) return;
    const prev = direction === 'row' ? ['left', 'up'] : ['up', 'left'];
    const next = direction === 'row' ? ['right', 'down'] : ['down', 'right'];
    let i: number | undefined;
    if (prev.includes(e.key)) i = nextEnabled(options, cursor, -1);
    else if (next.includes(e.key)) i = nextEnabled(options, cursor, 1);
    else if (e.key === 'home') i = edgeEnabled(options, false);
    else if (e.key === 'end') i = edgeEnabled(options, true);
    else if (e.key === 'space' || e.key === 'enter') i = cursor;
    if (i === undefined) return;
    pick(i);
    e.stopPropagation();
    e.preventDefault();
  };

  return (
    <Box flexDirection="column" flexShrink={0}>
      {label !== undefined ? typeof label === 'string' ? <Text color={props.labelColor ?? 'textMuted'}>{label.toUpperCase()}</Text> : label : null}
      <Box {...focusProps} flexDirection={direction} gap={props.gap ?? (direction === 'row' ? 3 : 0)} onKeyDown={onKeyDown}>
        {options.map((o, i) => {
          const on = i === selected;
          const off = disabled || o.disabled;
          const focused = isFocused && i === cursor;
          return (
            <Box
              key={o.value}
              flexDirection="column"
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
              <Box>
                <Mark
                  shape="circle"
                  on={on}
                  mark="●"
                  focused={focused}
                  hovered={hover === i}
                  disabled={off}
                  error={err}
                  colors={{ edge: props.circleColor, fill: props.checkedColor, mark: props.markColor, focus: props.focusColor }}
                />
                <ChoiceLabel label={o.label} focused={focused} disabled={off} on={on} color={props.color} focusBg={props.focusBg} />
              </Box>
              {o.description !== undefined ? (
                <Box paddingLeft={4}>
                  <Text color={off ? 'textDisabled' : 'textMuted'}>{o.description}</Text>
                </Box>
              ) : null}
            </Box>
          );
        })}
      </Box>
      {err && error !== true ? typeof error === 'string' ? <Text color={props.errorTextColor ?? 'dangerText'}>{error}</Text> : error : null}
    </Box>
  );
}

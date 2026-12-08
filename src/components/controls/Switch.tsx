import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import type { ColorValue } from '../../theme/theme.js';
import { useControllableState } from './internal.js';
import { ChoiceLabel } from './choice.js';

export interface SwitchProps {
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  onChange?: ((checked: boolean) => void) | undefined;
  label?: ReactNode;
  /** Label left (settings row style) or right of the track. Default `right`. */
  labelPosition?: 'left' | 'right' | undefined;
  /** Text shown after the track, such as `['On', 'Off']`. */
  stateLabels?: readonly [on: string, off: string] | undefined;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Label colour. */
  color?: ColorValue | undefined;
  /** Track colour when on (`primary`). */
  onColor?: ColorValue | undefined;
  /** Track colour when off (`borderInput`). */
  offColor?: ColorValue | undefined;
  /** Knob colour when on (`primaryText`). */
  knobOnColor?: ColorValue | undefined;
  /** Knob colour when off (`textMuted`). */
  knobOffColor?: ColorValue | undefined;
  /** Label highlight while focused (`selection`). */
  focusBg?: ColorValue | undefined;
}

/**
 * An on/off switch: a pill-shaped track with a knob. Click, Space or Enter
 * toggles it.
 *
 * ```tsx
 * <Switch label="Wi-Fi" checked={wifi} onChange={setWifi} />
 * ```
 */
export function Switch(props: SwitchProps): ReactNode {
  const { label, labelPosition = 'right', disabled = false, stateLabels } = props;
  const [checked, setChecked] = useControllableState(props.checked, props.defaultChecked ?? false, props.onChange);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const [hovered, hoverProps] = useHover();
  const track = disabled ? 'borderSubtle' : checked ? (props.onColor ?? 'primary') : hovered ? 'textGhost' : (props.offColor ?? 'borderInput');
  const knob = disabled ? 'textDisabled' : checked ? (props.knobOnColor ?? 'primaryText') : (props.knobOffColor ?? (hovered ? 'text' : 'textMuted'));
  const showLabel = label !== undefined && label !== null && label !== '';
  const trackEl = (
    <Text>
      <Text color={track}>▐</Text>
      <Text bg={track} color={knob} underline={isFocused && !showLabel}>
        {checked ? '  ●' : '●  '}
      </Text>
      <Text color={track}>▌</Text>
    </Text>
  );
  const labelEl = (
    <ChoiceLabel label={label} focused={isFocused} disabled={disabled} on={checked} color={props.color} focusBg={props.focusBg} leading={labelPosition === 'right'} />
  );
  return (
    <Box
      {...focusProps}
      {...hoverProps}
      flexShrink={0}
      onClick={() => {
        if (!disabled) setChecked(!checked);
      }}
    >
      {labelPosition === 'left' ? labelEl : null}
      {labelPosition === 'left' && showLabel ? <Box flexGrow={1} minWidth={1} /> : null}
      {trackEl}
      {labelPosition === 'right' ? labelEl : null}
      {stateLabels !== undefined ? <Text color={disabled ? 'textDisabled' : 'textMuted'}> {checked ? stateLabels[0] : stateLabels[1]}</Text> : null}
    </Box>
  );
}

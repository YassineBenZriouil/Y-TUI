import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import { useFocus, useHover } from '../../hooks/hooks.js';
import type { ColorValue } from '../../theme/theme.js';
import { useControllableState } from './internal.js';
import { ChoiceLabel, Mark } from './choice.js';
import { hasError } from './field.js';

export interface CheckboxProps {
  /** Controlled state. */
  checked?: boolean | undefined;
  /** Initial state when uncontrolled. */
  defaultChecked?: boolean | undefined;
  onChange?: ((checked: boolean) => void) | undefined;
  /** Shows `–` (mixed). Clicking still toggles `checked`. */
  indeterminate?: boolean | undefined;
  label?: ReactNode;
  /** Muted line under the label. */
  description?: ReactNode;
  /** Error message below (red edge). `true` sets only the red edge. */
  error?: ReactNode;
  disabled?: boolean | undefined;
  autoFocus?: boolean | undefined;
  tabIndex?: number | undefined;
  id?: string | undefined;
  /** Label colour. */
  color?: ColorValue | undefined;
  /** Edge of the empty box (`textMuted`). */
  boxColor?: ColorValue | undefined;
  /** Fill when checked (`primary`). */
  checkedColor?: ColorValue | undefined;
  /** Tick colour (`primaryText`). */
  markColor?: ColorValue | undefined;
  /** Edge while focused (`focusRing`). */
  focusColor?: ColorValue | undefined;
  /** Error message colour (`dangerText`). */
  errorTextColor?: ColorValue | undefined;
  /** Label highlight while focused (`selection`). */
  focusBg?: ColorValue | undefined;
  /** Error edge (`danger`). */
  errorColor?: ColorValue | undefined;
}

/**
 * A checkbox. The whole row is the click target; Space or Enter toggles it.
 *
 * ```tsx
 * <Checkbox label="Remember me" checked={remember} onChange={setRemember} />
 * ```
 */
export function Checkbox(props: CheckboxProps): ReactNode {
  const { label, description, error, disabled = false, indeterminate = false } = props;
  const [checked, setChecked] = useControllableState(props.checked, props.defaultChecked ?? false, props.onChange);
  const { isFocused, focusProps } = useFocus({ autoFocus: props.autoFocus, disabled, tabIndex: props.tabIndex, id: props.id });
  const [hovered, hoverProps] = useHover();
  const on = checked || indeterminate;
  const err = hasError(error);
  return (
    <Box flexDirection="column" flexShrink={0}>
      <Box
        {...focusProps}
        {...hoverProps}
        onClick={() => {
          if (!disabled) setChecked(!checked);
        }}
      >
        <Mark
          shape="box"
          on={on}
          mark={indeterminate ? '–' : '✓'}
          focused={isFocused}
          hovered={hovered}
          disabled={disabled}
          error={err}
          colors={{ edge: props.boxColor, fill: props.checkedColor, mark: props.markColor, focus: props.focusColor, error: props.errorColor }}
        />
        <ChoiceLabel label={label} focused={isFocused} disabled={disabled} on={on} color={props.color} focusBg={props.focusBg} />
      </Box>
      {description !== undefined ? (
        <Box paddingLeft={4}>{typeof description === 'string' ? <Text color="textMuted">{description}</Text> : description}</Box>
      ) : null}
      {err && error !== true ? (
        <Box paddingLeft={4}>{typeof error === 'string' ? <Text color={props.errorTextColor ?? 'dangerText'}>{error}</Text> : error}</Box>
      ) : null}
    </Box>
  );
}

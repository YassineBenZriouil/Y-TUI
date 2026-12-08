/** Glyph and label pieces shared by Checkbox, RadioGroup and Switch (internal). */
import type { ReactNode } from 'react';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';

export interface MarkColors {
  /** Edge of the empty box (`textMuted`). */
  edge?: ColorValue | undefined;
  /** Fill when checked (`primary`). */
  fill?: ColorValue | undefined;
  /** Mark on the fill (`primaryText`). */
  mark?: ColorValue | undefined;
  /** Edge while focused (`focusRing`). */
  focus?: ColorValue | undefined;
  /** Edge in the error state (`danger`). */
  error?: ColorValue | undefined;
}

/**
 * A three-cell mark: `[ ]` / `( )` when off, a filled block with `✓` / `●` /
 * `–` when on. Focus brightens the edge; on a filled mark it draws the
 * brackets inside the fill.
 */
export function Mark(props: {
  shape: 'box' | 'circle';
  on: boolean;
  mark: string;
  focused: boolean;
  hovered: boolean;
  disabled: boolean;
  error: boolean;
  colors: MarkColors;
}): ReactNode {
  const { shape, on, mark, focused, hovered, disabled, error, colors } = props;
  const [l, r] = shape === 'box' ? ['[', ']'] : ['(', ')'];
  if (on) {
    const fill = disabled ? 'textDisabled' : (colors.fill ?? 'primary');
    const fg = colors.mark ?? 'primaryText';
    return (
      <Text bg={fill} color={fg} bold>
        {focused ? l : ' '}
        {mark}
        {focused ? r : ' '}
      </Text>
    );
  }
  const edge = disabled
    ? 'textDisabled'
    : error
      ? (colors.error ?? 'danger')
      : focused
        ? (colors.focus ?? 'focusRing')
        : hovered
          ? 'text'
          : (colors.edge ?? 'textMuted');
  return (
    <Text color={edge} bold={focused}>
      {l} {r}
    </Text>
  );
}

/** The label next to a mark. Focus highlights it with the selection colour. */
export function ChoiceLabel(props: {
  label: ReactNode;
  focused: boolean;
  disabled: boolean;
  on: boolean;
  color?: ColorValue | undefined;
  focusBg?: ColorValue | undefined;
  /** Pad with a leading space (label right of the mark). Default true. */
  leading?: boolean | undefined;
}): ReactNode {
  const { label, focused, disabled, on, color, focusBg, leading = true } = props;
  if (label === undefined || label === null || label === '') return null;
  if (typeof label !== 'string') return label;
  return (
    <Text
      color={disabled ? 'textDisabled' : focused ? 'selectionText' : (color ?? (on ? 'text' : 'textSecondary'))}
      bg={focused && !disabled ? (focusBg ?? 'selection') : undefined}
    >
      {`${leading ? ' ' : ''}${label} `}
    </Text>
  );
}

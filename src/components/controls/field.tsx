/** Label / message frame shared by the text and select fields (internal). */
import type { ReactNode } from 'react';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import type { DimensionAuto } from '../../core/styles.js';

export interface FieldFrameProps {
  children: ReactNode;
  label?: ReactNode;
  /** Error message (string) or just the error state (`true`). */
  error?: ReactNode;
  hint?: ReactNode;
  width?: DimensionAuto | undefined;
  flexGrow?: number | undefined;
  labelColor?: ColorValue | undefined;
  errorColor?: ColorValue | undefined;
  disabled?: boolean | undefined;
}

/** Whether an `error` prop puts the field in its error state. */
export function hasError(error: ReactNode): boolean {
  return error !== undefined && error !== null && error !== false && error !== '';
}

export function FieldFrame(props: FieldFrameProps): ReactNode {
  const { children, label, error, hint, width, flexGrow, labelColor, errorColor, disabled } = props;
  const message = hasError(error) && error !== true ? error : hint;
  const isError = hasError(error) && error !== true;
  return (
    <Box flexDirection="column" flexShrink={0} {...(width !== undefined ? { width } : {})} {...(flexGrow !== undefined ? { flexGrow } : {})}>
      {label !== undefined && label !== null ? (
        typeof label === 'string' ? (
          <Text color={labelColor ?? (disabled === true ? 'textDisabled' : 'textMuted')} wrap="truncate">
            {label.toUpperCase()}
          </Text>
        ) : (
          label
        )
      ) : null}
      {children}
      {message !== undefined && message !== null && message !== false ? (
        typeof message === 'string' ? (
          <Text color={isError ? (errorColor ?? 'dangerText') : 'textMuted'}>
            {isError ? <Text color={errorColor ?? 'danger'}>✕ </Text> : null}
            {message}
          </Text>
        ) : (
          message
        )
      ) : null}
    </Box>
  );
}

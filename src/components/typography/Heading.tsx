import type { ReactNode } from 'react';
import type { AlignSelfValue } from '../../core/styles.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { BigText } from './BigText.js';
import type { BigTextFont } from './big-text-layout.js';
import { textContent } from './textContent.js';

export type HeadingSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';

/** Props of `<Heading>`. */
export interface HeadingProps {
  children?: ReactNode;
  /**
   * `sm`, `md`, `lg`: one-row bold text (`lg` adds a rule under it).
   * `xl` (≈3 rows), `2xl` (5 rows), `3xl` (7 rows): big block text, see `<BigText>`. Default `md`.
   */
  size?: HeadingSize | undefined;
  /** Text colour. Default `text` (`textSecondary` for `sm`). */
  color?: ColorValue | undefined;
  /** Horizontal gradient (two or more colours). Not used by the default theme. */
  gradient?: readonly ColorValue[] | undefined;
  align?: 'left' | 'center' | 'right' | undefined;
  /** Extra space between characters: cells for `sm`–`lg`, pixels for big sizes. */
  letterSpacing?: number | undefined;
  /** Big sizes only: `block` (default), `slim` or `shade`. */
  font?: BigTextFont | undefined;
  /** Big sizes, `shade` font: shadow colour. Default `textGhost`. */
  shadowColor?: ColorValue | undefined;
  /** `lg` only: colour of the rule under the heading. Default `borderInput`. */
  ruleColor?: ColorValue | undefined;
  /** Big sizes only: fixed wrap width in cells (default: measured). */
  width?: number | undefined;
  marginTop?: number | undefined;
  marginBottom?: number | undefined;
  marginX?: number | undefined;
  alignSelf?: AlignSelfValue | undefined;
}

function track(text: string, spacing: number): string {
  if (spacing <= 0) return text;
  return Array.from(text).join(' '.repeat(spacing));
}

/**
 * A heading in six sizes: three text sizes and three big block-font sizes.
 *
 * ```tsx
 * <Heading size="2xl">Y-TUI</Heading>
 * <Heading size="md">Settings</Heading>
 * ```
 */
export function Heading(props: HeadingProps): ReactNode {
  const { children, size = 'md', color, gradient, align, letterSpacing, font, shadowColor, ruleColor, width, ...layout } = props;
  if (size === 'xl' || size === '2xl' || size === '3xl') {
    return (
      <BigText size={size} font={font} color={color} gradient={gradient} shadowColor={shadowColor} align={align} letterSpacing={letterSpacing} width={width} {...layout}>
        {children}
      </BigText>
    );
  }
  const text = track(textContent(children), Math.max(0, Math.floor(letterSpacing ?? 0)));
  const line = (
    <Text bold color={color ?? (size === 'sm' ? 'textSecondary' : 'text')} gradient={gradient} align={align}>
      {text}
    </Text>
  );
  if (size !== 'lg') return Object.keys(layout).length > 0 ? <Box flexDirection="column" {...layout}>{line}</Box> : line;
  const self: AlignSelfValue = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
  return (
    <Box flexDirection="column" {...layout}>
      <Box flexDirection="column" alignSelf={self}>
        {line}
        <Text color={ruleColor ?? 'borderInput'} wrap="truncate-end">
          {'▔'.repeat(Math.max(1, text.length))}
        </Text>
      </Box>
    </Box>
  );
}

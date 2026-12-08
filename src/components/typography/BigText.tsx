import { useCallback, useState, type ReactNode } from 'react';
import type { LayoutRect } from '../../core/events.js';
import type { AlignSelfValue } from '../../core/styles.js';
import { useTerminalSize } from '../../hooks/hooks.js';
import { Box } from '../../primitives/Box.js';
import { Text } from '../../primitives/Text.js';
import type { ColorValue } from '../../theme/theme.js';
import { layoutBigText, type BigTextAlign, type BigTextFont, type BigTextSize } from './big-text-layout.js';
import { textContent } from './textContent.js';

/** Props of `<BigText>`. */
export interface BigTextProps {
  /** The text to draw (strings and numbers). Lowercase is drawn with capitals; unknown characters as `?`. */
  children?: ReactNode;
  /** Alternative to `children`. */
  text?: string | undefined;
  /** `xl` ≈ 3 rows, `2xl` = 5 rows (default), `3xl` = 7 rows per line. */
  size?: BigTextSize | undefined;
  /** `block` (default), `slim` (half width) or `shade` (with a drop shadow). */
  font?: BigTextFont | undefined;
  /** Glyph colour. Default: inherited text colour. */
  color?: ColorValue | undefined;
  /** Horizontal gradient across the whole block (two or more colours). Not used by the default theme. */
  gradient?: readonly ColorValue[] | undefined;
  /** Colour of the `shade` drop shadow. Default `textGhost`. */
  shadowColor?: ColorValue | undefined;
  /** Background behind the glyph block. Default: none. */
  bg?: ColorValue | undefined;
  /** Alignment of the block and of its wrapped lines in the available width. Default `left`. */
  align?: BigTextAlign | undefined;
  /** Empty pixels between glyphs (default 1). */
  letterSpacing?: number | undefined;
  /** Blank rows between wrapped lines (default 1). */
  lineGap?: number | undefined;
  /**
   * Wrap width in cells. Default: the width the parent gives (measured), so
   * long text wraps between words, and over-long words between glyphs.
   */
  width?: number | undefined;
  margin?: number | undefined;
  marginX?: number | undefined;
  marginY?: number | undefined;
  marginTop?: number | undefined;
  marginBottom?: number | undefined;
  marginLeft?: number | undefined;
  marginRight?: number | undefined;
  alignSelf?: AlignSelfValue | undefined;
  flexShrink?: number | undefined;
}

const SELF: Record<BigTextAlign, AlignSelfValue> = { left: 'flex-start', center: 'center', right: 'flex-end' };

/**
 * Big multi-row text drawn with Unicode block characters from Y-TUI's own pixel
 * fonts. Wraps between words when the available width is too small.
 *
 * ```tsx
 * <BigText size="3xl">12:45</BigText>
 * ```
 */
export function BigText(props: BigTextProps): ReactNode {
  const { children, text, size, font, color, gradient, shadowColor, bg, align = 'left', letterSpacing, lineGap, width, ...layout } = props;
  const source = text ?? textContent(children);
  const [measured, setMeasured] = useState<{ width: number; columns: number } | null>(null);
  const { columns } = useTerminalSize();
  const opts = { size, font, letterSpacing, lineGap, align };
  const natural = layoutBigText(source, opts).width;
  const available = width ?? (measured !== null && measured.columns === columns ? measured.width : undefined);
  const result = available === undefined || available >= natural ? layoutBigText(source, opts) : layoutBigText(source, { ...opts, width: available });
  const shade = shadowColor ?? 'textGhost';
  const onLayout = useCallback(
    (rect: LayoutRect) => {
      setMeasured((m) => (m !== null && m.width === rect.width && m.columns === columns ? m : { width: rect.width, columns }));
    },
    [columns],
  );

  return (
    <Box flexDirection="column" {...layout} {...(width === undefined ? { onLayout } : {})}>
      {width === undefined && natural > 0 ? (
        <Box height={0} overflow="hidden">
          <Text wrap="truncate-end">{'x'.repeat(natural)}</Text>
        </Box>
      ) : null}
      {result.height > 0 ? (
        <Box alignSelf={SELF[align]} flexShrink={0}>
          <Text wrap="truncate-end" color={color} bg={bg} gradient={gradient}>
            {result.rows.map((row, r) => (
              <Text key={r}>
                {row.map((run, i) =>
                  run.shadow || run.shadowBg ? (
                    <Text key={i} color={run.shadow ? shade : undefined} bg={run.shadowBg ? shade : undefined}>
                      {run.text}
                    </Text>
                  ) : (
                    run.text
                  ),
                )}
                {r < result.rows.length - 1 ? '\n' : ''}
              </Text>
            ))}
          </Text>
        </Box>
      ) : null}
    </Box>
  );
}

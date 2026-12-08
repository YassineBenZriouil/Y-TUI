import type { ReactNode } from 'react';
import type { AlignItemsValue, JustifyContentValue } from '../../core/styles.js';
import { Box, type BoxProps } from '../../primitives/Box.js';

/** Cross-axis alignment: short names or CSS values. */
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline' | AlignItemsValue;
/** Main-axis distribution: short names or CSS values. */
export type StackJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly' | JustifyContentValue;

/** Props of `<Stack>`: every `<Box>` prop plus shorthand layout props. */
export interface StackProps extends BoxProps {
  /** `column` (default for `Stack`/`VStack`) or `row` (`HStack`). */
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse' | undefined;
  /** Cells between children (default 0). */
  gap?: number | undefined;
  /** Cross-axis alignment (`alignItems`). */
  align?: StackAlign | undefined;
  /** Main-axis distribution (`justifyContent`). */
  justify?: StackJustify | undefined;
  /** Let children wrap onto new lines (`flexWrap: wrap`). */
  wrap?: boolean | undefined;
}

const ALIGN: Record<string, AlignItemsValue> = { start: 'flex-start', end: 'flex-end' };
const JUSTIFY: Record<string, JustifyContentValue> = { start: 'flex-start', end: 'flex-end', between: 'space-between', around: 'space-around', evenly: 'space-evenly' };

/** @internal Map short alignment names to CSS values. */
export function toAlignItems(a: StackAlign | undefined): AlignItemsValue | undefined {
  return a === undefined ? undefined : (ALIGN[a] ?? (a as AlignItemsValue));
}

/** @internal Map short justify names to CSS values. */
export function toJustify(j: StackJustify | undefined): JustifyContentValue | undefined {
  return j === undefined ? undefined : (JUSTIFY[j] ?? (j as JustifyContentValue));
}

/**
 * A flex container that stacks children with a gap. Column by default.
 *
 * ```tsx
 * <Stack gap={1} align="center">…</Stack>
 * ```
 */
export function Stack({ direction = 'column', align, justify, wrap, ...rest }: StackProps): ReactNode {
  return (
    <Box
      flexDirection={direction}
      alignItems={toAlignItems(align)}
      justifyContent={toJustify(justify)}
      flexWrap={wrap === true ? 'wrap' : undefined}
      {...rest}
    />
  );
}

/** Props of `<HStack>` / `<VStack>`. */
export type DirectionalStackProps = Omit<StackProps, 'direction'>;

/** Children side by side (a row). */
export function HStack(props: DirectionalStackProps): ReactNode {
  return <Stack {...props} direction="row" />;
}

/** Children on top of each other (a column). */
export function VStack(props: DirectionalStackProps): ReactNode {
  return <Stack {...props} direction="column" />;
}

/** Props of `<Center>`. */
export type CenterProps = BoxProps;

/** Centres its children on both axes. Grows to fill its parent by default (`flexGrow={1}`). */
export function Center(props: CenterProps): ReactNode {
  return <Box flexGrow={1} flexDirection="column" justifyContent="center" alignItems="center" {...props} />;
}

/** Props of `<Container>`. */
export interface ContainerProps extends BoxProps {
  /** Maximum content width in cells, padding included (default 80). */
  maxWidth?: number | undefined;
}

/** A centred column with a maximum width and side padding, like a web page container. */
export function Container({ maxWidth = 80, ...rest }: ContainerProps): ReactNode {
  return <Box flexDirection="column" width="100%" maxWidth={maxWidth} alignSelf="center" paddingX={2} {...rest} />;
}

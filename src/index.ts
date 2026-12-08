// Rendering
export { render } from './render.js';
export type { Instance, RenderOptions, OutputStream, InputStream, ProcessLike } from './render.js';

// Primitives
export { Box } from './primitives/Box.js';
export type { BoxProps } from './primitives/Box.js';
export { Text, Newline } from './primitives/Text.js';
export type { TextProps } from './primitives/Text.js';
export { Spacer } from './primitives/Spacer.js';
export { Portal } from './primitives/Portal.js';
export type { PortalProps } from './primitives/Portal.js';

// Hooks
export { useApp, useInput, useFocus, useFocusManager, useHover, useTerminalSize, measureElement } from './hooks/hooks.js';
export type {
  UseAppResult,
  UseInputOptions,
  UseFocusOptions,
  UseFocusResult,
  FocusProps,
  FocusManagerApi,
  HoverProps,
} from './hooks/hooks.js';
export type { TerminalSize } from './hooks/context.js';

// Theme
export { ThemeProvider, useTheme } from './theme/ThemeProvider.js';
export type { ThemeProviderProps } from './theme/ThemeProvider.js';
export { createTheme, ybzDark, ybzLight, resolveColor } from './theme/theme.js';
export type { Theme, ThemeColors, ThemeColorToken, ColorValue, DeepPartial } from './theme/theme.js';

// Events and element types
export { YEvent, KeyEvent, MouseEvent, WheelEvent, FocusEvent } from './core/events.js';
export type { LayoutRect, MouseEventType, FocusEventType } from './core/events.js';
export type { YElement } from './core/dom.js';
export type { KeyInfo, MouseButton } from './core/input.js';

// Layout and text types / utilities
export type { LayoutProps, Dimension, DimensionAuto } from './core/styles.js';
export type { BorderStyle, BorderChars } from './core/borders.js';
export { BORDERS } from './core/borders.js';
export type { TextWrap } from './core/text-layout.js';
export { wrapText } from './core/text-layout.js';
export { stringWidth, graphemes, stripAnsi } from './core/width.js';
export type { RGBA, ColorDepth } from './core/color.js';
export { parseColor, detectColorDepth, mix, gradientAt } from './core/color.js';
export { detectHyperlinks } from './core/hyperlinks.js';
export type { HyperlinkEnv } from './core/hyperlinks.js';
export * from './components/layout/index.js';
export * from './components/typography/index.js';
export * from './components/controls/index.js';
export * from './components/overlays/index.js';
export * from './components/data/index.js';
export * from './components/feedback/index.js';
export * from './components/retro/index.js';
export * from './components/mascot/index.js';
export * from './theme/phosphor.js';
export { useInterval, useTimeout, useAnimation, useReducedMotion, easings } from './hooks/motion.js';
export type { Easing, EasingName, UseAnimationOptions, Animation } from './hooks/motion.js';
export { detectReducedMotion } from './core/clock.js';

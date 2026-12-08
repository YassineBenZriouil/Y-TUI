import { createTheme, ybzDark, type Theme, type ThemeColors } from './theme.js';

/**
 * Phosphor themes: monochrome CRT palettes in a single hue. Opt-in only; the
 * default theme stays YBZ black and white.
 *
 * ```tsx
 * <ThemeProvider theme={phosphorAmber}>…</ThemeProvider>
 * render(<App />, { theme: phosphorGreen });
 * ```
 */

/** Brightness of each token, as a fraction of the phosphor colour over black. */
const LEVELS = {
  bg: 0.025,
  recessed: 0.025,
  surface: 0.045,
  card: 0.065,
  elevated: 0.065,
  border: 0.12,
  borderSubtle: 0.13,
  borderInput: 0.2,
  hover: 0.08,
  active: 0.12,
  text: 1,
  textSecondary: 0.8,
  textTertiary: 0.62,
  textMuted: 0.56,
  textGhost: 0.44,
  textDisabled: 0.3,
  placeholder: 0.3,
  primary: 1,
  focusRing: 1,
  selection: 0.3,
  selectionText: 1,
  iconActive: 1,
  iconInactive: 0.44,
} as const satisfies Partial<Record<keyof ThemeColors, number>>;

function hexByte(n: number): string {
  return Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
}

function shade(hex: string, level: number): string {
  const v = /^#?([0-9a-f]{6})$/i.exec(hex)?.[1];
  if (v === undefined) throw new TypeError(`Y-TUI: phosphor colour must be #rrggbb, got "${hex}".`);
  const n = Number.parseInt(v, 16);
  return `#${hexByte(((n >> 16) & 255) * level)}${hexByte(((n >> 8) & 255) * level)}${hexByte((n & 255) * level)}`;
}

/**
 * Build a phosphor theme from `ybzDark`: every text, surface, border, primary
 * and focus token becomes a brightness tier of `color` (#rrggbb). `danger`
 * keeps the YBZ red unless you pass another.
 */
export function createPhosphorTheme(name: string, color: string, danger: string = ybzDark.colors.danger): Theme {
  const colors: Partial<ThemeColors> = {};
  for (const [token, level] of Object.entries(LEVELS) as [keyof typeof LEVELS, number][]) {
    colors[token] = shade(color, level);
  }
  return createTheme(ybzDark, {
    name,
    colors: { ...colors, primaryText: '#000000', danger, dangerText: danger, scrim: 'rgba(0, 0, 0, 0.6)' },
  });
}

/** Amber phosphor (P3), like an 80s amber monochrome monitor. Opt-in. */
export const phosphorAmber: Theme = createPhosphorTheme('phosphor-amber', '#ffb000');

/** Green phosphor (P1), like an 80s green-screen terminal. Opt-in. */
export const phosphorGreen: Theme = createPhosphorTheme('phosphor-green', '#33ff66');

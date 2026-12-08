import type { BorderStyle } from '../core/borders.js';
import { parseColor, type RGBA } from '../core/color.js';

/**
 * Semantic colour tokens. Every colour prop accepts one of these names, and
 * resolves it against the nearest theme. Values are colour literals.
 * Mapped from the YBZ Design System (`tokens/themes/*.json`, `tokens/semantic/color.json`).
 */
export interface ThemeColors {
  /** Page ground (`color.bg.page`, `--c-bg`). The root fill. */
  bg: string;
  /** Recessed ground for inputs and wells inside a card (`color.bg.recessed`). */
  recessed: string;
  /** Chrome surface: sidebars, bars, menus, segmented track (`color.surface.chrome`, `--c-surface-1`). */
  surface: string;
  /** Content surface: cards, panels (`color.surface.card`, `--c-surface-2`). */
  card: string;
  /** Dialog surface (`component.dialog.bg` = `color.surface.card`). Toasts and tooltips use `surface`. */
  elevated: string;
  /** Structural border (`color.border.default`). */
  border: string;
  /** Hairline / card edge (`color.border.subtle`). Very low contrast by design. */
  borderSubtle: string;
  /** Input and ghost-button edge (`color.border.input`). */
  borderInput: string;
  /** Hover wash (`color.state.hover`). */
  hover: string;
  /** Selected / pressed fill (`color.state.active`). */
  active: string;
  /** Primary text (`color.text.primary`). Also the default text colour. */
  text: string;
  /** Secondary values (`color.text.secondary`). */
  textSecondary: string;
  /** Labels, sublabels (`color.text.tertiary`). */
  textTertiary: string;
  /** Metadata, helper text, inactive tabs (`color.text.muted`). */
  textMuted: string;
  /** Inactive icons, non-essential labels (`color.text.ghost`). */
  textGhost: string;
  /** Disabled text (`color.text.disabled`). */
  textDisabled: string;
  /** Input placeholder (`color.text.placeholder`). */
  placeholder: string;
  /** Primary button fill: the monochrome accent (`color.action.bg`). */
  primary: string;
  /** Label on a primary fill (`color.action.text`). */
  primaryText: string;
  /** Error / danger stroke and icon (`color.error.border`, #ff3b30). Errors only. */
  danger: string;
  /** Error copy (`color.error.text`). */
  dangerText: string;
  /** Keyboard focus ring (`color.focus-ring`). */
  focusRing: string;
  /** Translucent backdrop behind modals (`color.scrim`). */
  scrim: string;
  /** Selected text / highlighted rows (`color.selection.bg`). */
  selection: string;
  /** Text on a selection (`color.selection.text`). */
  selectionText: string;
  /** Active icon (`color.icon.active`). */
  iconActive: string;
  /** Inactive icon (`color.icon.inactive`). */
  iconInactive: string;
}

export type ThemeColorToken = keyof ThemeColors;

/** A Y-TUI theme. Extra keys are allowed for component-specific tokens. */
export interface Theme {
  name: string;
  mode: 'dark' | 'light';
  colors: ThemeColors;
  /** Default border style for cards and panels. */
  borderStyle: Exclude<BorderStyle, 'none'>;
  /** Border style for focused controls. */
  focusBorderStyle: Exclude<BorderStyle, 'none'>;
}

/** Recursive partial, used by `createTheme` overrides. */
export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

/** YBZ Design System, dark theme (the default). */
export const ybzDark: Theme = {
  name: 'ybz-dark',
  mode: 'dark',
  borderStyle: 'rounded',
  focusBorderStyle: 'rounded',
  colors: {
    bg: '#000000',
    recessed: '#000000',
    surface: '#0a0a0a',
    card: '#111111',
    elevated: '#111111',
    border: '#1a1a1a',
    borderSubtle: '#1e1e1e',
    borderInput: '#2a2a2a',
    hover: '#141414',
    active: '#1a1a1a',
    text: '#ffffff',
    textSecondary: '#c7c7c7',
    textTertiary: '#999999',
    textMuted: '#8a8a8a',
    textGhost: '#6e6e6e',
    textDisabled: '#4a4a4a',
    placeholder: '#4a4a4a',
    primary: '#ffffff',
    primaryText: '#000000',
    danger: '#ff3b30',
    dangerText: '#ff3b30',
    focusRing: '#ffffff',
    scrim: 'rgba(0, 0, 0, 0.6)',
    selection: '#4a4a4a',
    selectionText: '#ffffff',
    iconActive: '#ffffff',
    iconInactive: '#6e6e6e',
  },
};

/** YBZ Design System, light theme. */
export const ybzLight: Theme = {
  name: 'ybz-light',
  mode: 'light',
  borderStyle: 'rounded',
  focusBorderStyle: 'rounded',
  colors: {
    bg: '#f5f5f7',
    recessed: '#f5f5f7',
    surface: '#ffffff',
    card: '#fafafa',
    elevated: '#fafafa',
    border: '#d5d5d5',
    borderSubtle: '#e5e5e5',
    borderInput: '#c7c7c7',
    hover: '#f0f0f2',
    active: '#e8e8ed',
    text: '#1d1d1f',
    textSecondary: '#555555',
    textTertiary: '#888888',
    textMuted: '#6e6e73',
    textGhost: '#8e8e93',
    textDisabled: '#aeaeb2',
    placeholder: '#aeaeb2',
    primary: '#1d1d1f',
    primaryText: '#ffffff',
    danger: '#ff3b30',
    dangerText: '#1d1d1f',
    focusRing: '#1d1d1f',
    scrim: 'rgba(0, 0, 0, 0.25)',
    selection: '#c7c7c7',
    selectionText: '#1d1d1f',
    iconActive: '#1d1d1f',
    iconInactive: '#8e8e93',
  },
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function deepMerge(base: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue;
    const b = out[k];
    out[k] = isPlainObject(b) && isPlainObject(v) ? deepMerge(b, v) : v;
  }
  return out;
}

/**
 * Build a theme by deep-merging overrides onto a base (default `ybzDark`).
 *
 * ```ts
 * const t = createTheme({ colors: { primary: '#0a84ff' } });
 * const l = createTheme(ybzLight, { name: 'mine' });
 * ```
 */
export function createTheme(overrides?: DeepPartial<Theme>): Theme;
export function createTheme(base: Theme, overrides?: DeepPartial<Theme>): Theme;
export function createTheme(a?: Theme | DeepPartial<Theme>, b?: DeepPartial<Theme>): Theme {
  const isFull = (t: unknown): t is Theme => isPlainObject(t) && isPlainObject(t.colors) && typeof t.name === 'string' && b !== undefined;
  const base = isFull(a) ? a : ybzDark;
  const over = isFull(a) ? b : a;
  return deepMerge(base as unknown as Record<string, unknown>, (over ?? {})) as unknown as Theme;
}

/**
 * A colour value: a theme token name (`'text'`, `'textMuted'`, `'primary'`, …),
 * a hex string (`'#fff'`, `'#ffffff'`, `'#ffffff80'`), `'rgb(…)'`/`'rgba(…)'`,
 * a named colour (`'red'`, `'brightBlue'`, …) or `'transparent'`.
 */
 
export type ColorValue = ThemeColorToken | (string & {});

/**
 * Resolve a colour value against a theme. Theme tokens win over named colours.
 * Throws a TypeError for unknown values.
 */
export function resolveColor(value: ColorValue, theme: Theme): RGBA;
export function resolveColor(value: ColorValue | undefined, theme: Theme): RGBA | undefined;
export function resolveColor(value: ColorValue | undefined, theme: Theme): RGBA | undefined {
  if (value === undefined) return undefined;
  const colors = theme.colors as unknown as Record<string, string | undefined>;
  const token = Object.hasOwn(colors, value) ? colors[value] : undefined;
  const parsed = parseColor(token ?? value);
  if (parsed === undefined) {
    throw new TypeError(`Y-TUI: unknown colour "${value}". Use a theme token (${Object.keys(colors).join(', ')}), a hex value, rgb()/rgba() or a named colour.`);
  }
  return parsed;
}

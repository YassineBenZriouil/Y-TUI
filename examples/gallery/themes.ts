import { createTheme, phosphorAmber, phosphorGreen, ybzDark, ybzLight, type Theme } from '../../src/index.js';

/**
 * A custom theme built with `createTheme`: start from YBZ dark and override any colour token.
 * Dusk and the two phosphor themes are the only places the gallery uses hue; the YBZ defaults
 * stay black and white.
 */
export const dusk: Theme = createTheme(ybzDark, {
  name: 'dusk',
  colors: {
    bg: '#0d1024',
    recessed: '#090b1b',
    surface: '#11142c',
    card: '#161a38',
    elevated: '#1b2044',
    border: '#232a52',
    borderSubtle: '#1f2549',
    borderInput: '#353d74',
    hover: '#1d2250',
    active: '#283070',
    text: '#eef0ff',
    textSecondary: '#c4c9f5',
    textTertiary: '#a1a8dc',
    textMuted: '#8d94cc',
    textGhost: '#6f76ad',
    textDisabled: '#4a5084',
    placeholder: '#5c6296',
    primary: '#ffb86b',
    primaryText: '#1c1200',
    danger: '#ff5c7a',
    dangerText: '#ff8fa3',
    focusRing: '#7ee0d2',
    scrim: 'rgba(5,6,20,0.65)',
    selection: '#3b418f',
    selectionText: '#ffffff',
    iconActive: '#ffb86b',
    iconInactive: '#6f76ad',
  },
});

/** Hero gradient used only while the custom theme is active. */
export const DUSK_GRADIENT = ['#ffb86b', '#ff6fa8', '#9d8cff', '#7ee0d2'] as const;

/** Opt-in CRT palettes (`phosphorAmber`, `phosphorGreen`) appended to the cycle after Dusk. */
export const THEMES = { dark: ybzDark, light: ybzLight, custom: dusk, amber: phosphorAmber, green: phosphorGreen } as const;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS: readonly ThemeId[] = ['dark', 'light', 'custom', 'amber', 'green'];
export const THEME_LABELS: Record<ThemeId, string> = { dark: 'Dark', light: 'Light', custom: 'Dusk', amber: 'Amber', green: 'Green' };

export function nextTheme(id: ThemeId): ThemeId {
  return THEME_IDS[(THEME_IDS.indexOf(id) + 1) % THEME_IDS.length] ?? 'dark';
}

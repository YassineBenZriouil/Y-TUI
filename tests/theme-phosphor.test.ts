import { describe, expect, it } from 'vitest';
import { createPhosphorTheme, parseColor, phosphorAmber, phosphorGreen, ybzDark, type Theme } from '../src/index.js';

function hue(hex: string): number {
  const c = parseColor(hex);
  if (c === undefined) throw new Error(hex);
  const [r, g, b] = [c.r / 255, c.g / 255, c.b / 255];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function luma(hex: string): number {
  const c = parseColor(hex);
  if (c === undefined) throw new Error(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

describe.each([
  ['amber', phosphorAmber, '#ffb000'],
  ['green', phosphorGreen, '#33ff66'],
] as [string, Theme, string][])('phosphor %s', (_name, theme, base) => {
  it('is a dark theme built on ybzDark', () => {
    expect(theme.mode).toBe('dark');
    expect(theme.borderStyle).toBe(ybzDark.borderStyle);
    expect(Object.keys(theme.colors).sort()).toEqual(Object.keys(ybzDark.colors).sort());
  });

  it('is monochrome in one hue across text, borders, primary and focus', () => {
    const c = theme.colors;
    expect(c.text).toBe(base);
    expect(c.primary).toBe(base);
    expect(c.focusRing).toBe(base);
    for (const token of ['textSecondary', 'textTertiary', 'textMuted', 'textGhost', 'textDisabled', 'borderInput', 'border', 'card', 'selection'] as const) {
      expect(Math.abs(hue(c[token]) - hue(base))).toBeLessThan(4);
    }
  });

  it('keeps the text tiers in descending brightness', () => {
    const c = theme.colors;
    const tiers = [c.text, c.textSecondary, c.textTertiary, c.textMuted, c.textGhost, c.textDisabled].map(luma);
    for (let i = 1; i < tiers.length; i += 1) expect(tiers[i]).toBeLessThan(tiers[i - 1] as number);
    expect(luma(c.bg)).toBeLessThan(luma(c.card));
    expect(luma(c.card)).toBeLessThan(luma(c.borderInput));
  });

  it('keeps danger distinguishable from the phosphor hue', () => {
    const d = Math.abs(hue(theme.colors.danger) - hue(base));
    expect(Math.min(d, 360 - d)).toBeGreaterThan(30);
    expect(theme.colors.primaryText).toBe('#000000');
  });
});

describe('createPhosphorTheme', () => {
  it('builds from any #rrggbb and rejects anything else', () => {
    const t = createPhosphorTheme('ice', '#66ccff', '#ff3b30');
    expect(t.name).toBe('ice');
    expect(t.colors.text).toBe('#66ccff');
    expect(() => createPhosphorTheme('bad', 'amber')).toThrow(TypeError);
  });

  it('never becomes the default', () => {
    expect(ybzDark.name).toBe('ybz-dark');
    expect(ybzDark.colors.text).toBe('#ffffff');
  });
});

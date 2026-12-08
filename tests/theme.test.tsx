import { describe, expect, it } from 'vitest';
import { Box, Text, ThemeProvider, createTheme, resolveColor, useTheme, ybzDark, ybzLight } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

describe('themes', () => {
  it('mirror the YBZ Design System tokens', () => {
    expect(ybzDark.colors).toMatchObject({ bg: '#000000', card: '#111111', text: '#ffffff', primary: '#ffffff', primaryText: '#000000', danger: '#ff3b30' });
    expect(ybzDark.colors.elevated).toBe(ybzDark.colors.card);
    expect(ybzLight.colors).toMatchObject({ bg: '#f5f5f7', card: '#fafafa', elevated: '#fafafa', surface: '#ffffff', text: '#1d1d1f', primary: '#1d1d1f', danger: '#ff3b30', dangerText: '#1d1d1f' });
    expect(Object.keys(ybzLight.colors).sort()).toEqual(Object.keys(ybzDark.colors).sort());
  });

  it('use no accent colours: every default is grey except error red and the scrim', () => {
    for (const theme of [ybzDark, ybzLight]) {
      for (const [name, value] of Object.entries(theme.colors as unknown as Record<string, string>)) {
        const c = resolveColor(value, theme);
        const grey = Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) <= 6;
        if (!grey) expect(name).toMatch(/^danger/);
      }
    }
  });

  it('createTheme deep-merges overrides', () => {
    const t = createTheme({ name: 'mine', colors: { primary: '#0a84ff' } });
    expect(t.name).toBe('mine');
    expect(t.colors.primary).toBe('#0a84ff');
    expect(t.colors.bg).toBe(ybzDark.colors.bg);
    expect(ybzDark.colors.primary).toBe('#ffffff');
    const l = createTheme(ybzLight, { colors: { card: '#eeeeee' } });
    expect(l.mode).toBe('light');
    expect(l.colors.card).toBe('#eeeeee');
    expect(l.colors.text).toBe(ybzLight.colors.text);
  });

  it('resolves tokens, literals and named colours', () => {
    expect(resolveColor('textMuted', ybzDark)).toEqual({ r: 0x8a, g: 0x8a, b: 0x8a, a: 1 });
    expect(resolveColor('#123', ybzDark)).toEqual({ r: 0x11, g: 0x22, b: 0x33, a: 1 });
    expect(resolveColor('scrim', ybzDark).a).toBe(0.6);
    expect(resolveColor('red', ybzDark).r).toBeGreaterThan(200);
    expect(() => resolveColor('nope', ybzDark)).toThrow(TypeError);
  });

  it('nested ThemeProviders override a subtree; per-prop colours win', () => {
    function Swatch() {
      const theme = useTheme();
      return <Text>{theme.name}</Text>;
    }
    const t = renderTest(
      <Box flexDirection="column">
        <Box bg="card" width={10}>
          <Swatch />
        </Box>
        <ThemeProvider theme={ybzLight}>
          <Box bg="card" width={10} color="text">
            <Swatch />
          </Box>
          <Box bg="#ff00ff" width={10} />
        </ThemeProvider>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('ybz-dark\nybz-light\n');
    expect(t.cell(0, 0)?.bg).toBe('#111111');
    expect(t.cell(0, 1)?.bg).toBe('#fafafa');
    expect(t.cell(0, 1)?.fg).toBe('#1d1d1f');
  });
});

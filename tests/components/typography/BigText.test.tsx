import { describe, expect, it } from 'vitest';
import { BIG_TEXT_CHARSET, BigText, Box, FONT_5, FONT_7, Heading, layoutBigText, measureBigText, ybzDark } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

const REQUIRED = `ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?:;-_+=/'"()&%#@* `;

describe('pixel fonts', () => {
  for (const font of [FONT_5, FONT_7]) {
    it(`${font.name}: has every required glyph, rectangular and ${font.height} rows tall`, () => {
      for (const ch of REQUIRED) {
        const g = font.glyphs[ch];
        expect(g, `glyph ${JSON.stringify(ch)}`).toBeDefined();
        expect(g?.length, `height of ${ch}`).toBe(font.height);
        const w = g?.[0]?.length ?? 0;
        expect(w).toBeGreaterThan(0);
        for (const row of g ?? []) {
          expect(row.length, `row width of ${ch}`).toBe(w);
          expect(row).toMatch(/^[#.]+$/);
        }
      }
      expect(Object.keys(font.glyphs).sort()).toEqual(Array.from(BIG_TEXT_CHARSET).sort());
    });
  }
});

describe('layoutBigText', () => {
  const text = (rows: ReturnType<typeof layoutBigText>['rows']): string[] => rows.map((r) => r.map((run) => run.text).join(''));

  it('sizes: xl 3 rows, 2xl 5 rows, 3xl 7 rows', () => {
    expect(measureBigText('HI', { size: 'xl' }).height).toBe(3);
    expect(measureBigText('HI', { size: '2xl' }).height).toBe(5);
    expect(measureBigText('HI', { size: '3xl' }).height).toBe(7);
  });

  it('draws 2xl with double-width full blocks', () => {
    // H = 4 px, spacing 1, I = 3 px → 8 px → 16 cells.
    const l = layoutBigText('HI', { size: '2xl' });
    expect(l.width).toBe(16);
    expect(text(l.rows)[0]).toBe('██    ██  ██████');
  });

  it('draws xl with half blocks and slim xl with quadrants', () => {
    const half = text(layoutBigText('H', { size: 'xl' }).rows);
    expect(half).toEqual(['█  █', '█▀▀█', '▀  ▀']);
    const quad = text(layoutBigText('H', { size: 'xl', font: 'slim' }).rows);
    expect(quad).toEqual(['▌▐', '▛▜', '▘▝']);
  });

  it('maps lowercase to capitals and unknown characters to ?', () => {
    expect(text(layoutBigText('abc').rows)).toEqual(text(layoutBigText('ABC').rows));
    expect(text(layoutBigText('~').rows)).toEqual(text(layoutBigText('?').rows));
  });

  it('wraps between words and breaks over-long words between glyphs', () => {
    const l = layoutBigText('AB CD', { size: 'xl', width: 10 });
    expect(l.lines).toEqual(['AB', 'CD']);
    expect(l.height).toBe(3 + 1 + 3);
    expect(l.width).toBeLessThanOrEqual(10);
    const long = layoutBigText('ABCDEF', { size: 'xl', width: 10 });
    expect(long.lines).toEqual(['AB', 'CD', 'EF']);
  });

  it('pads every row to the block width and aligns lines', () => {
    const l = layoutBigText('I\nHH', { size: 'xl', align: 'right' });
    const rows = text(l.rows);
    for (const r of rows) expect(r.length).toBe(l.width);
    expect(rows[0]?.startsWith(' ')).toBe(true);
  });

  it('shade adds a shadow pixel down and right', () => {
    const l = layoutBigText('.', { size: '2xl', font: 'shade' });
    expect(l.height).toBe(6);
    expect(l.width).toBe(4);
    const last = l.rows[5] ?? [];
    expect(last.some((r) => r.shadow)).toBe(true);
  });

  it('applies letterSpacing in pixels', () => {
    expect(measureBigText('II', { size: 'xl', letterSpacing: 3 }).width).toBe(3 + 3 + 3);
  });

  it('returns an empty layout for blank text', () => {
    expect(measureBigText('   ')).toEqual({ width: 0, height: 0 });
  });
});

describe('<BigText>', () => {
  it('renders block rows with the colour prop', () => {
    const t = renderTest(<BigText size="xl" color="danger">HI</BigText>, { columns: 20, rows: 4 });
    expect(t.lastFrame().split('\n').slice(0, 3)).toEqual(['█  █ ▀█▀', '█▀▀█  █', '▀  ▀ ▀▀▀']);
    expect(t.cell(0, 0)?.fg).toBe('#ff3b30');
  });

  it('wraps to the measured width and unwraps when the terminal grows', () => {
    const t = renderTest(<BigText size="2xl">GO GO</BigText>, { columns: 20, rows: 12 });
    // "GO" = 4+1+4 = 9 px = 18 cells; "GO GO" is 42 cells.
    expect(t.lastFrame().split('\n').filter((l) => l.trim() !== '').length).toBe(10);
    t.resize(60, 12);
    expect(t.lastFrame().split('\n').filter((l) => l.trim() !== '').length).toBe(5);
    t.resize(20, 12);
    expect(t.lastFrame().split('\n').filter((l) => l.trim() !== '').length).toBe(10);
  });

  it('respects an explicit width', () => {
    const t = renderTest(<BigText size="xl" width={9}>AB CD</BigText>, { columns: 80, rows: 10 });
    expect(t.lastFrame().split('\n').filter((l) => l.trim() !== '').length).toBe(6);
  });

  it('aligns the block in the available width', () => {
    const t = renderTest(<BigText size="xl" align="right">I</BigText>, { columns: 20, rows: 3 });
    expect(t.cell(19, 0)?.char).toBe('▀');
    expect(t.cell(18, 1)?.char).toBe('█');
    expect(t.cell(0, 1)?.char).toBe(' ');
  });

  it('wraps inside a centred column and a row', () => {
    const t = renderTest(
      <Box flexDirection="column" alignItems="center">
        <BigText size="xl">AB CD</BigText>
      </Box>,
      { columns: 12, rows: 8 },
    );
    expect(t.lastFrame()).not.toContain('…');
    expect(t.lastFrame().split('\n').filter((l) => l.trim() !== '').length).toBe(6);
  });

  it('paints the shade shadow in shadowColor', () => {
    const t = renderTest(<BigText size="2xl" font="shade" shadowColor="#ff0000">.</BigText>, { columns: 10, rows: 7 });
    expect(t.cell(2, 5)?.fg).toBe('#ff0000');
  });

  it('supports a gradient across the block', () => {
    const t = renderTest(<BigText size="2xl" gradient={['#000000', '#ffffff']}>HH</BigText>, { columns: 30, rows: 6 });
    expect(t.cell(0, 0)?.fg).not.toBe(t.cell(17, 0)?.fg);
  });
});

describe('<Heading>', () => {
  it('renders sm/md/lg as bold text', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Heading size="md">Settings</Heading>
        <Heading size="sm">Small</Heading>
        <Heading size="lg">Large</Heading>
      </Box>,
      { columns: 20, rows: 4 },
    );
    expect(t.lastFrame()).toBe('Settings\nSmall\nLarge\n▔▔▔▔▔');
    expect(t.cell(0, 0)?.bold).toBe(true);
    expect(t.cell(0, 0)?.fg).toBe(ybzDark.colors.text);
    expect(t.cell(0, 1)?.fg).toBe(ybzDark.colors.textSecondary);
  });

  it('tracks small headings with letterSpacing', () => {
    const t = renderTest(<Heading letterSpacing={1}>abc</Heading>, { columns: 20, rows: 1 });
    expect(t.lastFrame()).toBe('a b c');
  });

  it('renders big sizes as block text', () => {
    const t = renderTest(<Heading size="3xl">I</Heading>, { columns: 20, rows: 7 });
    expect(t.lastFrame().split('\n')).toHaveLength(7);
    expect(t.cell(0, 0)?.char).toBe('█');
  });
});

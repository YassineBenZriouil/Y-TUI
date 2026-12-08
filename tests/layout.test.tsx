import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, Newline, Portal, Spacer, Text, ybzDark, ybzLight } from '../src/index.js';
import { liveYogaNodes } from '../src/core/styles.js';
import { renderTest } from '../src/testing/index.js';

describe('layout', () => {
  it('lays out rows by default (web-like) and the root as a column', () => {
    const t = renderTest(
      <>
        <Box>
          <Text>a</Text>
          <Text>b</Text>
        </Box>
        <Text>c</Text>
      </>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('ab\nc\n');
  });

  it('supports column direction, gap, padding and margin', () => {
    const t = renderTest(
      <Box flexDirection="column" gap={1} padding={1} marginLeft={2}>
        <Text>one</Text>
        <Text>two</Text>
      </Box>,
      { columns: 12, rows: 6 },
    );
    expect(t.lastFrame()).toBe(['', '   one', '', '   two', '', ''].join('\n'));
  });

  it('justifies and aligns', () => {
    const t = renderTest(
      <Box width={10} height={3} justifyContent="space-between" alignItems="flex-end">
        <Text>L</Text>
        <Text>R</Text>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('\n\nL        R');
    const c = renderTest(
      <Box width={9} height={3} justifyContent="center" alignItems="center">
        <Text>mid</Text>
      </Box>,
      { columns: 9, rows: 3 },
    );
    expect(c.lastFrame()).toBe('\n   mid\n');
  });

  it('supports Spacer, flexGrow and percentages', () => {
    const t = renderTest(
      <Box width={20}>
        <Text>a</Text>
        <Spacer />
        <Text>b</Text>
      </Box>,
      { columns: 20, rows: 1 },
    );
    expect(t.lastFrame()).toBe('a                  b');
    const p = renderTest(
      <Box width={20}>
        <Box width="50%" bg="#ff0000" height={1} />
        <Box flexGrow={1} bg="#00ff00" height={1} />
      </Box>,
      { columns: 20, rows: 1 },
    );
    expect(p.cell(9, 0)?.bg).toBe('#ff0000');
    expect(p.cell(10, 0)?.bg).toBe('#00ff00');
    expect(p.cell(19, 0)?.bg).toBe('#00ff00');
  });

  it('wraps flex items', () => {
    const t = renderTest(
      <Box width={6} flexWrap="wrap">
        <Text>aaa</Text>
        <Text>bbb</Text>
        <Text>ccc</Text>
      </Box>,
      { columns: 6, rows: 2 },
    );
    expect(t.lastFrame()).toBe('aaabbb\nccc');
  });

  it('respects min and max sizes', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Box minWidth={5} bg="#ff0000" height={1} alignSelf="flex-start" />
        <Box maxWidth={3} bg="#00ff00" height={1} />
      </Box>,
      { columns: 10, rows: 2 },
    );
    expect(t.cell(4, 0)?.bg).toBe('#ff0000');
    expect(t.cell(5, 0)?.bg).toBe(ybzDark.colors.bg);
    expect(t.cell(2, 1)?.bg).toBe('#00ff00');
    expect(t.cell(3, 1)?.bg).toBe(ybzDark.colors.bg);
  });

  it('positions absolute children relative to their parent', () => {
    const t = renderTest(
      <Box width={10} height={4} marginLeft={2} marginTop={1}>
        <Box position="absolute" top={1} left={3}>
          <Text>X</Text>
        </Box>
        <Box position="absolute" bottom={0} right={0}>
          <Text>Y</Text>
        </Box>
      </Box>,
      { columns: 14, rows: 6 },
    );
    expect(t.find('X')).toEqual({ x: 5, y: 2 });
    expect(t.find('Y')).toEqual({ x: 11, y: 4 });
  });

  it('hides display="none" boxes', () => {
    const t = renderTest(
      <Box>
        <Box display="none">
          <Text>hidden</Text>
        </Box>
        <Text>shown</Text>
      </Box>,
      { columns: 10, rows: 1 },
    );
    expect(t.lastFrame()).toBe('shown');
  });

  it('resets removed props on rerender', () => {
    const t = renderTest(
      <Box width={4} borderStyle="single" paddingLeft={2}>
        <Text>x</Text>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toContain('┌──┐');
    t.rerender(
      <Box>
        <Text>x</Text>
      </Box>,
    );
    expect(t.lastFrame()).toBe('x\n\n');
  });

  it('frees every yoga node on unmount, including portal content', () => {
    const before = liveYogaNodes();
    const t = renderTest(
      <Box>
        <Text>a</Text>
        <Portal>
          <Box>
            <Text>b</Text>
          </Box>
        </Portal>
      </Box>,
      { columns: 5, rows: 2 },
    );
    expect(liveYogaNodes()).toBeGreaterThan(before);
    t.unmount();
    expect(liveYogaNodes()).toBe(before);
  });

  it('frees nodes removed by state changes', () => {
    let toggle: () => void = () => undefined;
    function App() {
      const [on, setOn] = useState(true);
      toggle = () => {
        setOn((v) => !v);
      };
      return <Box>{on ? <Box><Text>a</Text><Text>b</Text></Box> : null}</Box>;
    }
    const t = renderTest(<App />, { columns: 5, rows: 1 });
    const withChildren = liveYogaNodes();
    t.act(toggle);
    expect(liveYogaNodes()).toBe(withChildren - 3);
    t.act(toggle);
    expect(liveYogaNodes()).toBe(withChildren);
    t.unmount();
  });
});

describe('borders', () => {
  it('draws each border style', () => {
    const frames: Record<string, string> = {};
    for (const style of ['single', 'rounded', 'double', 'heavy', 'ascii'] as const) {
      const t = renderTest(
        <Box borderStyle={style} width={4} height={3} />,
        { columns: 4, rows: 3 },
      );
      frames[style] = t.lastFrame();
    }
    expect(frames).toEqual({
      single: '┌──┐\n│  │\n└──┘',
      rounded: '╭──╮\n│  │\n╰──╯',
      double: '╔══╗\n║  ║\n╚══╝',
      heavy: '┏━━┓\n┃  ┃\n┗━━┛',
      ascii: '+--+\n|  |\n+--+',
    });
  });

  it('borders take layout space and content sits inside', () => {
    const t = renderTest(
      <Box borderStyle="rounded" paddingX={1}>
        <Text>hi</Text>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('╭────────╮\n│ hi     │\n╰────────╯');
  });

  it('supports hidden sides and per-side colours', () => {
    const t = renderTest(
      <Box borderStyle="single" borderTop={false} borderRight={false} borderLeftColor="#ff3b30" borderBottomColor="#ffffff" width={4} height={2} />,
      { columns: 4, rows: 2 },
    );
    expect(t.lastFrame()).toBe('│\n└───');
    expect(t.cell(0, 0)?.fg).toBe('#ff3b30');
    expect(t.cell(1, 1)?.fg).toBe('#ffffff');
  });

  it('defaults the border colour to the inherited text colour', () => {
    const t = renderTest(
      <Box color="#c7c7c7">
        <Box borderStyle="single" width={3} height={3} />
      </Box>,
      { columns: 3, rows: 3 },
    );
    expect(t.cell(0, 0)?.fg).toBe('#c7c7c7');
  });
});

describe('text', () => {
  it('wraps to the available width', () => {
    const t = renderTest(
      <Box width={10}>
        <Text>the quick brown fox jumps</Text>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('the quick\nbrown fox\njumps');
  });

  it('truncates', () => {
    const t = renderTest(
      <Box flexDirection="column" width={8}>
        <Text wrap="truncate">hello world</Text>
        <Text wrap="truncate-middle">hello world</Text>
        <Text wrap="truncate-start">hello world</Text>
      </Box>,
      { columns: 8, rows: 3 },
    );
    expect(t.lastFrame()).toBe('hello w…\nhell…rld\n…o world');
  });

  it('aligns lines', () => {
    const t = renderTest(
      <Box flexDirection="column" width={9}>
        <Text align="center">abc</Text>
        <Text align="right">abc</Text>
      </Box>,
      { columns: 9, rows: 2 },
    );
    expect(t.lastFrame()).toBe('   abc\n      abc');
  });

  it('applies styles and inherits through nested spans', () => {
    const t = renderTest(
      <Text color="#c7c7c7" bold>
        a<Text color="#ff3b30" italic>b</Text>
        <Text underline dim strikethrough inverse>c</Text>
      </Text>,
      { columns: 5, rows: 1 },
    );
    expect(t.lastFrame()).toBe('abc');
    expect(t.cell(0, 0)).toMatchObject({ fg: '#c7c7c7', bold: true, italic: false });
    expect(t.cell(1, 0)).toMatchObject({ fg: '#ff3b30', bold: true, italic: true });
    expect(t.cell(2, 0)).toMatchObject({ fg: '#c7c7c7', underline: true, dim: true, strikethrough: true, inverse: true });
  });

  it('uses theme tokens and the root defaults', () => {
    const t = renderTest(<Text color="textMuted">x</Text>, { columns: 2, rows: 1 });
    expect(t.cell(0, 0)).toMatchObject({ fg: ybzDark.colors.textMuted, bg: ybzDark.colors.bg });
    const l = renderTest(<Text>x</Text>, { columns: 2, rows: 1, theme: ybzLight });
    expect(l.cell(0, 0)).toMatchObject({ fg: ybzLight.colors.text, bg: ybzLight.colors.bg });
  });

  it('keeps box backgrounds under text and paints span backgrounds on glyphs only', () => {
    const t = renderTest(
      <Box bg="card" width={6}>
        <Text>
          a<Text bg="#ff3b30">b</Text>
        </Text>
      </Box>,
      { columns: 6, rows: 1 },
    );
    expect(t.cell(0, 0)?.bg).toBe(ybzDark.colors.card);
    expect(t.cell(1, 0)?.bg).toBe('#ff3b30');
    expect(t.cell(2, 0)?.bg).toBe(ybzDark.colors.card);
  });

  it('renders wide characters in two cells', () => {
    const t = renderTest(<Text>日本😀x</Text>, { columns: 10, rows: 1 });
    expect(t.lastFrame()).toBe('日本😀x');
    expect(t.cell(0, 0)).toMatchObject({ char: '日', width: 2 });
    expect(t.cell(1, 0)).toMatchObject({ char: '', width: 0 });
    expect(t.cell(6, 0)).toMatchObject({ char: 'x', width: 1 });
  });

  it('supports Newline and gradients', () => {
    const t = renderTest(
      <Box width={5} flexDirection="column">
        <Text>
          a<Newline />b
        </Text>
        <Text gradient={['#000000', '#ffffff']}>xxxxx</Text>
      </Box>,
      { columns: 5, rows: 3 },
    );
    expect(t.lastFrame()).toBe('a\nb\nxxxxx');
    expect(t.cell(0, 2)?.fg).toBe('#000000');
    expect(t.cell(4, 2)?.fg).toBe('#ffffff');
    expect(t.cell(2, 2)?.fg).toBe('#808080');
  });

  it('rejects raw strings outside Text and unknown colours', () => {
    expect(() => renderTest(<Box>oops</Box>)).toThrow(/inside <Text>/);
    expect(() => renderTest(<Text color="nope">x</Text>)).toThrow(/unknown colour/);
  });
});

describe('clipping, scrolling and layering', () => {
  it('clips children with overflow hidden', () => {
    const t = renderTest(
      <Box width={6} height={3} borderStyle="single" overflow="hidden">
        <Text>abcdefghij</Text>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('┌────┐\n│abcd│\n└────┘');
  });

  it('scrolls children with scrollTop', () => {
    const t = renderTest(
      <Box height={2} overflow="hidden" flexDirection="column" scrollTop={1}>
        <Box flexDirection="column" flexShrink={0}>
          <Text>row0</Text>
          <Text>row1</Text>
          <Text>row2</Text>
        </Box>
      </Box>,
      { columns: 6, rows: 3 },
    );
    expect(t.lastFrame()).toBe('row1\nrow2\n');
  });

  it('paints higher zIndex siblings on top', () => {
    const t = renderTest(
      <Box width={6} height={1}>
        <Box position="absolute" zIndex={2}>
          <Text>top</Text>
        </Box>
        <Box position="absolute">
          <Text>bottom</Text>
        </Box>
      </Box>,
      { columns: 6, rows: 1 },
    );
    expect(t.lastFrame()).toBe('toptom');
  });

  it('paints portals above the app and blends translucent scrims', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Text>background</Text>
        <Portal>
          <Box width="100%" height="100%" bg="scrim" justifyContent="center" alignItems="center">
            <Box bg="elevated" paddingX={1}>
              <Text>hi</Text>
            </Box>
          </Box>
        </Portal>
      </Box>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('background\n    hi\n');
    // The scrim (black at 60%) dims the white text below.
    expect(t.cell(0, 0)?.fg).toBe('#666666');
    expect(t.cell(3, 1)?.bg).toBe(ybzDark.colors.elevated);
  });

  it('resizes', () => {
    const t = renderTest(
      <Box width="100%" justifyContent="flex-end">
        <Text>R</Text>
      </Box>,
      { columns: 5, rows: 1 },
    );
    expect(t.lastFrame()).toBe('    R');
    t.resize(8, 1);
    expect(t.lastFrame()).toBe('       R');
  });
});

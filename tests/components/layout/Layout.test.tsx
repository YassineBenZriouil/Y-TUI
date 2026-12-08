import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Center, Container, Divider, Grid, HStack, ScrollView, Stack, Text, VStack, ybzDark } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

describe('Stack', () => {
  it('stacks a column by default with a gap', () => {
    const t = renderTest(
      <Stack gap={1}>
        <Text>a</Text>
        <Text>b</Text>
      </Stack>,
      { columns: 5, rows: 3 },
    );
    expect(t.lastFrame()).toBe('a\n\nb');
  });

  it('HStack lays out a row with justify and align shorthands', () => {
    const t = renderTest(
      <HStack width={10} height={3} justify="between" align="end">
        <Text>L</Text>
        <Text>R</Text>
      </HStack>,
      { columns: 10, rows: 3 },
    );
    expect(t.lastFrame()).toBe('\n\nL        R');
  });

  it('VStack centres children and wraps rows', () => {
    const t = renderTest(
      <VStack align="center" width={9}>
        <Text>x</Text>
      </VStack>,
      { columns: 9, rows: 1 },
    );
    expect(t.lastFrame()).toBe('    x');
    const w = renderTest(
      <HStack wrap width={5} gap={1}>
        <Text>aa</Text>
        <Text>bb</Text>
        <Text>cc</Text>
      </HStack>,
      { columns: 5, rows: 3 },
    );
    expect(w.lastFrame()).toBe('aa bb\n\ncc');
  });
});

describe('Center and Container', () => {
  it('Center fills its parent and centres both axes', () => {
    const t = renderTest(
      <Center>
        <Text>hi</Text>
      </Center>,
      { columns: 10, rows: 5 },
    );
    expect(t.find('hi')).toEqual({ x: 4, y: 2 });
  });

  it('Container caps the width and centres', () => {
    const t = renderTest(
      <Container maxWidth={20} paddingX={0} bg="card">
        <Text>c</Text>
      </Container>,
      { columns: 40, rows: 2 },
    );
    expect(t.find('c')).toEqual({ x: 10, y: 0 });
    expect(t.cell(9, 0)?.bg).not.toBe(ybzDark.colors.card);
    expect(t.cell(29, 0)?.bg).toBe(ybzDark.colors.card);
    expect(t.cell(30, 0)?.bg).not.toBe(ybzDark.colors.card);
  });
});

describe('Grid', () => {
  it('splits equal columns and wraps children into rows', () => {
    const t = renderTest(
      <Grid columns={3} columnGap={1} rowGap={1}>
        <Text>a</Text>
        <Text>bbbbbb</Text>
        <Text>c</Text>
        <Text>d</Text>
      </Grid>,
      { columns: 32, rows: 3 },
    );
    // (32 - 2 gaps) / 3 = 10 cells per column.
    expect(t.lastFrame()).toBe('a          bbbbbb     c\n\nd');
  });

  it('follows a template of fr, fixed and auto tracks', () => {
    const t = renderTest(
      <Grid columns={['1fr', '2fr', 5]}>
        <Text>a</Text>
        <Text>b</Text>
        <Text>c</Text>
      </Grid>,
      { columns: 35, rows: 1 },
    );
    expect(t.find('a')?.x).toBe(0);
    expect(t.find('b')?.x).toBe(10);
    expect(t.find('c')?.x).toBe(30);
  });

  it('picks the column count from minItemWidth and the measured width', () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map((s) => <Text key={s}>{s}</Text>);
    const t = renderTest(<Grid minItemWidth={10} gap={0}>{items}</Grid>, { columns: 30, rows: 3 });
    expect(t.lastFrame().split('\n')[0]).toBe('a         b         c');
    t.resize(20, 3);
    expect(t.lastFrame().split('\n').slice(0, 3)).toEqual(['a         b', 'c         d', 'e']);
  });
});

describe('Divider', () => {
  it('draws a full-width line in borderInput', () => {
    const t = renderTest(<Divider />, { columns: 6, rows: 1 });
    expect(t.lastFrame()).toBe('──────');
    expect(t.cell(0, 0)?.fg).toBe(ybzDark.colors.borderInput);
  });

  it('places a label', () => {
    expect(renderTest(<Divider label="Or" />, { columns: 12, rows: 1 }).lastFrame()).toBe('──── Or ────');
    expect(renderTest(<Divider label="Or" labelAlign="left" />, { columns: 12, rows: 1 }).lastFrame()).toBe('── Or ──────');
    expect(renderTest(<Divider label="Or" labelAlign="right" variant="double" />, { columns: 12, rows: 1 }).lastFrame()).toBe('══════ Or ══');
  });

  it('draws a vertical line in a row', () => {
    const t = renderTest(
      <HStack height={2}>
        <Text>a</Text>
        <Divider orientation="vertical" spacing={1} />
        <Text>b</Text>
      </HStack>,
      { columns: 6, rows: 2 },
    );
    expect(t.lastFrame()).toBe('a │ b\n  │');
  });
});

const LINES = Array.from({ length: 20 }, (_, i) => `line ${i}`);

function Scroller(props: { onScroll?: (n: number) => void; autoFocus?: boolean }): ReactNode {
  return (
    <ScrollView height={5} autoFocus={props.autoFocus} onScroll={props.onScroll}>
      {LINES.map((l) => (
        <Text key={l}>{l}</Text>
      ))}
    </ScrollView>
  );
}

describe('ScrollView', () => {
  it('clips content and shows a scrollbar', () => {
    const t = renderTest(<Scroller />, { columns: 12, rows: 5 });
    expect(t.lastFrame().split('\n')[0]).toBe('line 0     ┃');
    expect(t.lastFrame().split('\n')[4]).toBe('line 4     │');
  });

  it('scrolls with the wheel and clamps at the end', () => {
    const t = renderTest(<Scroller />, { columns: 12, rows: 5 });
    t.wheel(2, 2, 1);
    expect(t.lastFrame().split('\n')[0]).toContain('line 2');
    t.wheel(2, 2, 50);
    expect(t.lastFrame().split('\n')[0]).toContain('line 15');
    expect(t.lastFrame().split('\n')[4]).toBe('line 19    ┃');
    t.wheel(2, 2, -50);
    expect(t.lastFrame().split('\n')[0]).toContain('line 0');
  });

  it('scrolls with the keyboard when focused, with a focus-coloured thumb', () => {
    const seen: number[] = [];
    const t = renderTest(<Scroller autoFocus onScroll={(n) => { seen.push(n); }} />, { columns: 12, rows: 5 });
    expect(t.cell(11, 0)?.fg).toBe(ybzDark.colors.focusRing);
    t.press('down');
    expect(t.lastFrame().split('\n')[0]).toContain('line 1');
    t.press('pagedown');
    expect(t.lastFrame().split('\n')[0]).toContain('line 5');
    t.press('end');
    expect(t.lastFrame().split('\n')[0]).toContain('line 15');
    t.press('home');
    expect(t.lastFrame().split('\n')[0]).toContain('line 0');
    expect(seen).toEqual([1, 5, 15, 0]);
  });

  it('jumps when the track is clicked', () => {
    const t = renderTest(<Scroller />, { columns: 12, rows: 5 });
    t.click(11, 4);
    expect(t.lastFrame().split('\n')[0]).toContain('line 15');
  });

  it('can be controlled', () => {
    let set: (n: number) => void = () => undefined;
    function Controlled(): ReactNode {
      const [top, setTop] = useState(3);
      set = setTop;
      return (
        <ScrollView height={5} scrollTop={top} onScroll={setTop}>
          {LINES.map((l) => (
            <Text key={l}>{l}</Text>
          ))}
        </ScrollView>
      );
    }
    const t = renderTest(<Controlled />, { columns: 12, rows: 5 });
    expect(t.lastFrame().split('\n')[0]).toContain('line 3');
    t.act(() => { set(10); });
    expect(t.lastFrame().split('\n')[0]).toContain('line 10');
  });

  it('hides the scrollbar when content fits', () => {
    const t = renderTest(
      <ScrollView height={3}>
        <Text>short</Text>
      </ScrollView>,
      { columns: 12, rows: 3 },
    );
    expect(t.lastFrame()).toBe('short\n\n');
    expect(t.lastFrame()).not.toContain('│');
  });
});

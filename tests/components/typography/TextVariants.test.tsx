import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, Caption, Code, Kbd, Label, Link, Paragraph, Text, ybzDark } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

const c = ybzDark.colors;

describe('text variants', () => {
  it('Paragraph wraps in textSecondary and holds inline Code and Kbd', () => {
    const t = renderTest(
      <Paragraph>
        Run <Code>npm i</Code> then <Kbd>Enter</Kbd>
      </Paragraph>,
      { columns: 40, rows: 2 },
    );
    expect(t.lastFrame()).toBe('Run  npm i  then  Enter\n');
    expect(t.cell(0, 0)?.fg).toBe(c.textSecondary);
    const code = t.find('npm') ?? { x: -1, y: -1 };
    expect(t.cell(code.x, code.y)?.bg).toBe(c.active);
    expect(t.cell(code.x, code.y)?.fg).toBe(c.text);
    const kbd = t.find('Enter') ?? { x: -1, y: -1 };
    expect(t.cell(kbd.x, kbd.y)?.bold).toBe(true);
  });

  it('Caption is muted; colours are overridable', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Caption>meta</Caption>
        <Caption color="danger">err</Caption>
      </Box>,
      { columns: 10, rows: 2 },
    );
    expect(t.cell(0, 0)?.fg).toBe(c.textMuted);
    expect(t.cell(0, 1)?.fg).toBe('#ff3b30');
  });

  it('Label is uppercase and tracked', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Label>Build log</Label>
        <Label letterSpacing={0}>tight</Label>
      </Box>,
      { columns: 30, rows: 2 },
    );
    expect(t.lastFrame()).toBe('B U I L D   L O G\nTIGHT');
  });

  it('Kbd joins several keys with +', () => {
    const t = renderTest(<Text><Kbd keys={['Ctrl', 'K']} /></Text>, { columns: 20, rows: 1 });
    expect(t.lastFrame()).toBe(' Ctrl + K');
  });

  it('Code block fills a padded box', () => {
    const t = renderTest(<Code variant="block">{'a\nb'}</Code>, { columns: 10, rows: 4 });
    expect(t.lastFrame()).toBe('\n  a\n  b\n');
    expect(t.cell(0, 0)?.bg).toBe(c.active);
  });
});

function LinkDemo(props: { disabled?: boolean }): ReactNode {
  const [n, setN] = useState(0);
  return (
    <Box gap={1}>
      <Link disabled={props.disabled} onClick={() => { setN((x) => x + 1); }}>Docs</Link>
      <Text>{`n=${n}`}</Text>
    </Box>
  );
}

describe('<Link>', () => {
  it('clicks, underlines on hover and activates from the keyboard', () => {
    const t = renderTest(<LinkDemo />, { columns: 20, rows: 1 });
    expect(t.cell(0, 0)?.underline).toBe(false);
    expect(t.cell(0, 0)?.fg).toBe(c.textSecondary);
    t.hover(1, 0);
    expect(t.cell(0, 0)?.underline).toBe(true);
    expect(t.cell(0, 0)?.fg).toBe(c.text);
    t.click(1, 0);
    expect(t.lastFrame()).toBe('Docs n=1');
    t.hover(15, 0);
    expect(t.cell(0, 0)?.bg).toBe(c.active);
    t.press('enter');
    t.press('space');
    expect(t.lastFrame()).toBe('Docs n=3');
  });

  it('takes Tab focus with a visible focus state', () => {
    const t = renderTest(<LinkDemo />, { columns: 20, rows: 1 });
    t.press('tab');
    expect(t.cell(0, 0)?.bg).toBe(c.active);
    expect(t.cell(0, 0)?.underline).toBe(true);
  });

  it('does nothing when disabled', () => {
    const t = renderTest(<LinkDemo disabled />, { columns: 20, rows: 1 });
    t.click(1, 0);
    t.press('tab', 'enter');
    expect(t.lastFrame()).toBe('Docs n=0');
    expect(t.cell(0, 0)?.fg).toBe(c.textDisabled);
  });
});

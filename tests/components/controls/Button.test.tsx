import { describe, expect, it, vi } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { Text } from '../../../src/primitives/Text.js';
import { Button, Card } from '../../../src/components/controls/index.js';
import { at, cellAt } from './helpers.js';

describe('Button', () => {
  it('fires onClick from mouse, Enter and Space', () => {
    const onClick = vi.fn();
    const t = renderTest(<Button autoFocus onClick={onClick}>Save</Button>, { columns: 30, rows: 5 });
    const p = at(t, 'Save');
    t.click(p.x, p.y);
    t.press('enter');
    t.press('space');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('ignores clicks while disabled or loading and is skipped by Tab', () => {
    const onClick = vi.fn();
    const t = renderTest(
      <Box gap={1}>
        <Button disabled onClick={onClick}>Off</Button>
        <Button loading onClick={onClick}>Busy</Button>
      </Box>,
      { columns: 40, rows: 5 },
    );
    const p = at(t, 'Off');
    t.click(p.x, p.y);
    const b = at(t, 'Busy');
    t.click(b.x, b.y);
    expect(onClick).not.toHaveBeenCalled();
    t.press('tab');
    expect(t.focused()).not.toBeNull();
    t.press('enter');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('paints the primary fill with the theme primary and shows focus', () => {
    const t = renderTest(
      <Box gap={1}>
        <Button variant="primary">Go</Button>
        <Button>Other</Button>
      </Box>,
      { columns: 40, rows: 5 },
    );
    const p = at(t, 'Go');
    expect(cellAt(t, p.x, p.y).bg).toBe('#ffffff');
    expect(cellAt(t, p.x, p.y).fg).toBe('#000000');
    const o = at(t, 'Other');
    const edgeBefore = cellAt(t, o.x - 3, o.y - 1).fg;
    t.press('tab', 'tab');
    expect(cellAt(t, o.x - 3, o.y - 1).fg).not.toBe(edgeBefore);
  });

  it('accepts colour overrides', () => {
    const t = renderTest(<Button variant="primary" bg="#ff00ff" color="#00ff00">Go</Button>, { columns: 30, rows: 5 });
    const p = at(t, 'Go');
    expect(cellAt(t, p.x, p.y).bg).toBe('#ff00ff');
    expect(cellAt(t, p.x, p.y).fg).toBe('#00ff00');
  });

  it('renders sm as one row', () => {
    const t = renderTest(<Button size="sm" variant="primary" icon="+">New</Button>, { columns: 30, rows: 3 });
    expect(t.lastFrame().split('\n')[0]).toContain('+ New');
  });
});

describe('Card', () => {
  it('renders header, body and footer', () => {
    const t = renderTest(
      <Card title="Revenue" subtitle="Last 30 days" headerRight="+12%" footer="Updated now" width={40}>
        <Text>$48,210</Text>
      </Card>,
      { columns: 50, rows: 14 },
    );
    const f = t.lastFrame();
    for (const s of ['Revenue', 'Last 30 days', '+12%', '$48,210', 'Updated now']) expect(f).toContain(s);
    expect(at(t, 'Revenue').y).toBeLessThan(at(t, '$48,210').y);
    expect(cellAt(t, at(t, '$48,210').x, at(t, '$48,210').y).bg).toBe('#111111');
  });

  it('is a button when interactive: Tab focus, Enter and click', () => {
    const onClick = vi.fn();
    const t = renderTest(
      <Card title="Open project" onClick={onClick} width={30}>
        <Text>body</Text>
      </Card>,
      { columns: 40, rows: 10 },
    );
    t.press('tab');
    expect(t.focused()).not.toBeNull();
    t.press('enter');
    const p = at(t, 'body');
    t.click(p.x, p.y);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('is not focusable when static', () => {
    const t = renderTest(<Card title="Static">x</Card>, { columns: 30, rows: 8 });
    t.press('tab');
    expect(t.focused()).toBeNull();
  });
});

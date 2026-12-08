import { describe, expect, it, vi } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { Checkbox, RadioGroup, SegmentedControl, Switch, Tabs } from '../../../src/components/controls/index.js';
import { at, cellAt } from './helpers.js';

describe('Checkbox', () => {
  it('toggles with Space, Enter and click on the label', () => {
    const onChange = vi.fn();
    const t = renderTest(<Checkbox autoFocus label="Remember me" onChange={onChange} />, { columns: 30, rows: 3 });
    expect(t.lastFrame()).toContain('[ ]');
    t.press('space');
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(t.lastFrame()).toContain('✓');
    t.press('enter');
    expect(onChange).toHaveBeenLastCalledWith(false);
    const p = at(t, 'Remember');
    t.click(p.x + 3, p.y);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });

  it('respects controlled value and disabled', () => {
    const onChange = vi.fn();
    const t = renderTest(
      <Box flexDirection="column">
        <Checkbox checked={false} label="A" onChange={onChange} />
        <Checkbox disabled label="B" onChange={onChange} />
      </Box>,
      { columns: 30, rows: 3 },
    );
    const a = at(t, 'A');
    t.click(a.x, a.y);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(t.lastFrame()).not.toContain('✓');
    const b = at(t, 'B');
    t.click(b.x, b.y);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('highlights the label while focused', () => {
    const t = renderTest(<Checkbox label="Focus me" />, { columns: 30, rows: 3 });
    const p = at(t, 'Focus');
    expect(cellAt(t, p.x, p.y).bg).toBe('#000000');
    t.press('tab');
    expect(cellAt(t, p.x, p.y).bg).toBe('#4a4a4a');
  });
});

describe('RadioGroup', () => {
  it('moves and selects with arrows, skipping disabled; clicks select', () => {
    const onChange = vi.fn();
    const t = renderTest(
      <RadioGroup autoFocus label="Plan" options={['Free', { value: 'Pro', disabled: true }, 'Team']} defaultValue="Free" onChange={onChange} />,
      { columns: 30, rows: 6 },
    );
    expect(t.lastFrame()).toContain('PLAN');
    t.press('down');
    expect(onChange).toHaveBeenLastCalledWith('Team');
    t.press('down');
    expect(onChange).toHaveBeenLastCalledWith('Free');
    const p = at(t, 'Team');
    t.click(p.x, p.y);
    expect(onChange).toHaveBeenLastCalledWith('Team');
    expect(t.lastFrame()).toMatch(/●\)? *Team/);
  });
});

describe('Switch', () => {
  it('toggles and shows state labels', () => {
    const onChange = vi.fn();
    const t = renderTest(<Switch autoFocus label="Wi-Fi" stateLabels={['On', 'Off']} onChange={onChange} />, { columns: 30, rows: 3 });
    expect(t.lastFrame()).toContain('Off');
    t.press('space');
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(t.lastFrame()).toContain('On');
  });
});

describe('SegmentedControl', () => {
  it('selects with arrows and clicks; defaults to the first option', () => {
    const onChange = vi.fn();
    const t = renderTest(<SegmentedControl autoFocus options={['Dark', 'Light', 'Auto']} onChange={onChange} />, { columns: 40, rows: 4 });
    const d = at(t, 'Dark');
    expect(cellAt(t, d.x, d.y).bg).toBe('#ffffff');
    t.press('right');
    expect(onChange).toHaveBeenLastCalledWith('Light');
    t.press('end');
    expect(onChange).toHaveBeenLastCalledWith('Auto');
    t.click(d.x, d.y);
    expect(onChange).toHaveBeenLastCalledWith('Dark');
  });
});

describe('Tabs', () => {
  const items = [
    { value: 'a', label: 'Overview', content: 'Panel A' },
    { value: 'b', label: 'Logs', badge: 3, content: 'Panel B' },
    { value: 'c', label: 'Hidden', disabled: true, content: 'Panel C' },
  ];
  it('switches panels with arrows and clicks', () => {
    const onChange = vi.fn();
    const t = renderTest(<Tabs autoFocus items={items} onChange={onChange} />, { columns: 50, rows: 6 });
    expect(t.lastFrame()).toContain('Panel A');
    t.press('right');
    expect(t.lastFrame()).toContain('Panel B');
    t.press('right');
    expect(t.lastFrame()).toContain('Panel A');
    const p = at(t, 'Logs');
    t.click(p.x, p.y);
    expect(onChange).toHaveBeenLastCalledWith('b');
    const h = at(t, 'Hidden');
    t.click(h.x, h.y);
    expect(t.lastFrame()).toContain('Panel B');
  });

  it('works in the segmented variant', () => {
    const t = renderTest(<Tabs variant="segmented" items={items} defaultValue="b" />, { columns: 50, rows: 8 });
    expect(t.lastFrame()).toContain('Panel B');
    expect(t.lastFrame()).toContain('╭');
  });
});

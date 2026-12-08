import { describe, expect, it, vi } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { Select } from '../../../src/components/controls/index.js';
import { at } from './helpers.js';

const fruits = ['Apple', 'Banana', { value: 'Cherry', disabled: true }, 'Date', 'Elderberry'] as const;

describe('Select', () => {
  it('opens with Enter, moves with arrows (skipping disabled) and picks with Enter', () => {
    const onChange = vi.fn();
    const t = renderTest(
      <Box width={30}>
        <Select autoFocus label="Fruit" options={fruits} onChange={onChange} />
      </Box>,
      { columns: 40, rows: 16 },
    );
    expect(t.lastFrame()).toContain('Select…');
    t.press('enter');
    expect(t.lastFrame()).toContain('Elderberry');
    t.press('down', 'down');
    t.press('enter');
    expect(onChange).toHaveBeenCalledWith('Date');
    expect(t.lastFrame()).not.toContain('Elderberry');
    expect(t.lastFrame()).toContain('Date');
  });

  it('opens on click, picks on click, closes on click outside and Esc', () => {
    const onChange = vi.fn();
    const t = renderTest(
      <Box width={30} flexDirection="column">
        <Select options={fruits} defaultValue="Apple" onChange={onChange} />
      </Box>,
      { columns: 40, rows: 16 },
    );
    const p = at(t, 'Apple');
    t.click(p.x, p.y);
    const b = at(t, 'Banana');
    t.click(b.x, b.y);
    expect(onChange).toHaveBeenCalledWith('Banana');
    t.click(p.x, p.y);
    expect(t.lastFrame()).toContain('Elderberry');
    t.click(38, 15);
    expect(t.lastFrame()).not.toContain('Elderberry');
    t.click(p.x, p.y);
    t.press('escape');
    expect(t.lastFrame()).not.toContain('Elderberry');
  });

  it('filters with searchable and jumps with typeahead', () => {
    const onChange = vi.fn();
    const t = renderTest(
      <Box width={30} flexDirection="column" gap={1}>
        <Select autoFocus searchable options={fruits} onChange={onChange} />
      </Box>,
      { columns: 40, rows: 16 },
    );
    t.press('enter');
    t.type('err');
    expect(t.lastFrame()).not.toContain('Banana');
    t.press('enter');
    expect(onChange).toHaveBeenCalledWith('Elderberry');

    const t2 = renderTest(<Select autoFocus options={fruits} onChange={onChange} />, { columns: 40, rows: 16 });
    t2.press('down', 'd', 'enter');
    expect(onChange).toHaveBeenLastCalledWith('Date');
  });

  it('opens above the field when there is no room below', () => {
    const t = renderTest(
      <Box flexDirection="column" width={30} height="100%" justifyContent="flex-end">
        <Select autoFocus options={fruits} defaultValue="Apple" />
      </Box>,
      { columns: 40, rows: 12 },
    );
    t.press('enter');
    expect(at(t, 'Banana').y).toBeLessThan(at(t, '▴').y);
  });
});

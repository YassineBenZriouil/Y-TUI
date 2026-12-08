import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, List, type ListKey } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

const fruits = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry', 'Fig', 'Grape'];

describe('List', () => {
  it('renders a window of rows with a scrollbar and moves the cursor with arrows', () => {
    const t = renderTest(<List items={fruits} height={3} autoFocus />, { columns: 20, rows: 3 });
    expect(t.lastFrame()).toContain('Apple');
    expect(t.lastFrame()).not.toContain('Date');
    expect(t.lastFrame()).toContain('┃');
    t.press('down', 'down', 'down');
    expect(t.lastFrame()).toContain('› Date');
    expect(t.lastFrame()).not.toContain('Apple');
    t.press('end');
    expect(t.lastFrame()).toContain('› Grape');
    t.press('home');
    expect(t.lastFrame()).toContain('› Apple');
    t.press('pagedown');
    expect(t.lastFrame()).toContain('› Date');
  });

  it('single selection follows the cursor and paints the selected row', () => {
    const picked: string[] = [];
    const t = renderTest(<List items={fruits} height={4} autoFocus onSelect={(f) => picked.push(f)} />, { columns: 20, rows: 4 });
    t.press('down');
    expect(picked).toEqual(['Banana']);
    const pos = t.find('Banana');
    expect(pos).not.toBeNull();
    if (pos) expect(t.cell(pos.x, pos.y)?.bg).toBe('#4a4a4a');
  });

  it('multiple selection: space toggles, click toggles, shift+click ranges, ctrl+a selects all', () => {
    let keys: ListKey[] = [];
    const t = renderTest(<List items={fruits} height={7} selectionMode="multiple" autoFocus onSelectionChange={(k) => { keys = k; }} />, { columns: 20, rows: 7 });
    t.press('space');
    expect(keys).toEqual([0]);
    t.click(5, 2);
    expect(keys).toEqual([0, 2]);
    t.click(5, 4, { shift: true });
    expect(keys).toEqual([2, 3, 4]);
    t.press('ctrl+a');
    expect(keys).toHaveLength(7);
    expect(t.lastFrame()).toContain('✓ Apple');
  });

  it('enter and double click activate', () => {
    const activated: string[] = [];
    const t = renderTest(<List items={fruits} height={7} autoFocus onActivate={(f) => activated.push(f)} />, { columns: 20, rows: 7 });
    t.press('down', 'enter');
    t.click(4, 3);
    t.click(4, 3);
    expect(activated).toEqual(['Banana', 'Date']);
  });

  it('wheel scrolls without moving the cursor; hover highlights', () => {
    const t = renderTest(<List items={fruits} height={3} autoFocus />, { columns: 20, rows: 3 });
    t.wheel(2, 1, 1);
    expect(t.lastFrame()).not.toContain('Apple');
    t.hover(4, 1);
    const pos = t.find('Cherry');
    expect(pos).not.toBeNull();
    if (pos) expect(t.cell(pos.x, pos.y)?.bg).toBe('#141414');
  });

  it('type-ahead jumps to matching labels', () => {
    const t = renderTest(<List items={fruits} height={7} autoFocus />, { columns: 20, rows: 7 });
    t.press('g');
    expect(t.lastFrame()).toContain('› Grape');
    const u = renderTest(<List items={['Cab', 'Cherry', 'Chive']} height={3} autoFocus />, { columns: 20, rows: 3 });
    u.press('c', 'h', 'i');
    expect(u.lastFrame()).toContain('› Chive');
  });

  it('virtualises 10k items', () => {
    const many = Array.from({ length: 10_000 }, (_, i) => `Row ${i}`);
    const start = performance.now();
    const t = renderTest(<List items={many} height={10} autoFocus />, { columns: 30, rows: 10 });
    t.press('end');
    expect(t.lastFrame()).toContain('› Row 9999');
    for (let i = 0; i < 20; i++) t.press('pageup');
    expect(t.lastFrame()).toContain('Row 9799');
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it('fills its parent when no height is given, and supports controlled selection and renderItem', () => {
    function App(): ReactNode {
      const [sel, setSel] = useState<ListKey[]>(['Fig']);
      return (
        <Box flexDirection="column" height={4}>
          <List
            items={fruits}
            getKey={(f) => f}
            selectedKeys={sel}
            onSelectionChange={setSel}
            autoFocus
            renderItem={(f, s) => <Box><Box width={2}><Box>{s.selected ? <TextX v="*" /> : <TextX v=" " />}</Box></Box><TextX v={f} /></Box>}
          />
        </Box>
      );
    }
    const t = renderTest(<App />, { columns: 20, rows: 4 });
    expect(t.lastFrame().split('\n')).toHaveLength(4);
    t.press('end');
    expect(t.lastFrame()).toContain('* Grape');
  });

  it('shows the empty text', () => {
    const t = renderTest(<List items={[]} height={2} emptyText="No matches" />, { columns: 20, rows: 2 });
    expect(t.lastFrame()).toContain('No matches');
  });

  it('type-ahead and double click windows close on the app clock', () => {
    const u = renderTest(<List items={['Cab', 'Cherry', 'Chive', 'Hops']} height={4} autoFocus />, { columns: 20, rows: 4 });
    u.press('c', 'h');
    expect(u.lastFrame()).toContain('› Cherry');
    u.advance(700);
    u.press('h');
    expect(u.lastFrame()).toContain('› Hops');

    const activated: string[] = [];
    const t = renderTest(<List items={fruits} height={7} autoFocus onActivate={(f) => activated.push(f)} />, { columns: 20, rows: 7 });
    t.click(4, 3);
    t.advance(400);
    t.click(4, 3);
    expect(activated).toEqual([]);
    t.advance(100);
    t.click(4, 3);
    expect(activated).toEqual(['Date']);
  });
});

import { Text } from '../../../src/index.js';
function TextX({ v }: { v: string }): ReactNode {
  return <Text>{v}</Text>;
}

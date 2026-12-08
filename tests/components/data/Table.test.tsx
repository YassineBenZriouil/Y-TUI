import { describe, expect, it } from 'vitest';
import { Table, type TableColumn, type TableKey, type TableSort } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

interface Row {
  id: number;
  name: string;
  qty: number;
}
const rows: Row[] = [
  { id: 1, name: 'Bolt', qty: 30 },
  { id: 2, name: 'Anchor', qty: 5 },
  { id: 3, name: 'Clamp', qty: 12 },
  { id: 4, name: 'Dowel', qty: 1200 },
];
const columns: TableColumn<Row>[] = [
  { key: 'name', header: 'Item', sortable: true },
  { key: 'qty', header: 'Qty', width: 8, sortable: true },
];
const lines = (frame: string): string[] => frame.split('\n');

describe('Table', () => {
  it('renders an uppercase header, a divider and right-aligned numbers', () => {
    const t = renderTest(<Table columns={columns} data={rows} height={6} />, { columns: 30, rows: 6 });
    const f = lines(t.lastFrame());
    expect(f[0]).toContain('ITEM');
    expect(f[1]).toContain('────');
    expect(f[2]).toMatch(/Bolt\s+30$/);
    expect(t.lastFrame()).toContain('1,200');
  });

  it('sorts by clicking a header: asc, desc, off', () => {
    const sorts: (TableSort | null)[] = [];
    const t = renderTest(<Table columns={columns} data={rows} height={6} onSortChange={(s) => sorts.push(s)} />, { columns: 30, rows: 6 });
    const h = t.find('ITEM');
    if (!h) throw new Error('no header');
    t.click(h.x, h.y);
    expect(lines(t.lastFrame())[2]).toContain('Anchor');
    expect(t.lastFrame()).toContain('ITEM ▲');
    t.click(h.x, h.y);
    expect(lines(t.lastFrame())[2]).toContain('Dowel');
    t.click(h.x, h.y);
    expect(lines(t.lastFrame())[2]).toContain('Bolt');
    expect(sorts).toEqual([{ key: 'name', direction: 'asc' }, { key: 'name', direction: 'desc' }, null]);
  });

  it('sorts with the keyboard: right picks a column, s sorts numerically', () => {
    const t = renderTest(<Table columns={columns} data={rows} height={6} autoFocus />, { columns: 30, rows: 6 });
    t.press('right', 's');
    expect(lines(t.lastFrame())[2]).toContain('Anchor');
    expect(lines(t.lastFrame())[5]).toContain('Dowel');
    t.press('s');
    expect(lines(t.lastFrame())[2]).toContain('Dowel');
  });

  it('selects rows by keyboard and mouse, activates with Enter', () => {
    let keys: TableKey[] = [];
    const activated: string[] = [];
    const t = renderTest(
      <Table columns={columns} data={rows} getRowKey={(r) => r.id} height={6} selectionMode="multiple" autoFocus onSelectionChange={(k) => { keys = k; }} onRowActivate={(r) => activated.push(r.name)} />,
      { columns: 30, rows: 6 },
    );
    t.press('space', 'down', 'space');
    expect(keys).toEqual([1, 2]);
    t.click(5, 5, { shift: true });
    expect(keys).toEqual([2, 3, 4]);
    t.press('enter');
    expect(activated).toEqual(['Dowel']);
    const pos = t.find('Clamp');
    if (pos) expect(t.cell(pos.x, pos.y)?.bg).toBe('#4a4a4a');
  });

  it('keeps the header sticky while the body scrolls', () => {
    const many = Array.from({ length: 50 }, (_, i) => ({ id: i, name: `Part ${i}`, qty: i }));
    const t = renderTest(<Table columns={columns} data={many} height={6} autoFocus />, { columns: 30, rows: 6 });
    t.press('end');
    const f = lines(t.lastFrame());
    expect(f[0]).toContain('ITEM');
    expect(f[5]).toContain('Part 49');
    t.wheel(5, 3, -3);
    expect(lines(t.lastFrame())[0]).toContain('ITEM');
  });

  it('shows an empty state and zebra rows', () => {
    const t = renderTest(<Table columns={columns} data={[]} height={4} />, { columns: 30, rows: 4 });
    expect(t.lastFrame()).toContain('No rows');
    const z = renderTest(<Table columns={columns} data={rows} height={6} zebra selectionMode="none" />, { columns: 30, rows: 6 });
    expect(z.cell(10, 3)?.bg).toBe('#111111');
    expect(z.cell(10, 2)?.bg).toBe('#000000');
  });
});

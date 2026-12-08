import { describe, expect, it } from 'vitest';
import { BarChart, KeyValue, LineChart, Sparkline, Stat } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

describe('Sparkline', () => {
  it('maps values onto eighth blocks and keeps the latest points', () => {
    const t = renderTest(<Sparkline data={[0, 1, 2, 3, 4, 5, 6, 7, 8]} />, { columns: 12, rows: 1 });
    expect(t.lastFrame()).toBe('▁▁▂▃▄▅▆▇█');
    const w = renderTest(<Sparkline data={[9, 9, 1, 8]} width={2} />, { columns: 4, rows: 1 });
    expect(w.lastFrame()).toBe('▁█');
  });
});

describe('BarChart', () => {
  it('draws horizontal bars with sub-cell precision, labels and values', () => {
    const t = renderTest(<BarChart barLength={10} data={[{ label: 'A', value: 100 }, { label: 'Bb', value: 55 }]} />, { columns: 30, rows: 2 });
    const [a, b] = t.lastFrame().split('\n');
    expect(a).toBe('A  ██████████ 100');
    expect(b).toContain('Bb █████▌');
    expect(b).toContain('55');
  });

  it('draws vertical bars with values above and labels below', () => {
    const t = renderTest(<BarChart orientation="vertical" height={2} barWidth={1} data={[{ label: 'x', value: 4 }, { label: 'y', value: 2 }]} />, { columns: 10, rows: 4 });
    const f = t.lastFrame().split('\n');
    expect(f[0]).toContain('4');
    expect(f[1]).toMatch(/█.*2/);
    expect(f[2]).toMatch(/█.*█/);
    expect(f[3]).toMatch(/x.*y/);
  });
});

describe('LineChart', () => {
  it('plots braille dots inside axes with tick and direct labels', () => {
    const t = renderTest(
      <LineChart width={20} height={4} series={[{ name: 'up', data: [0, 1, 2, 3, 4] }, { name: 'flat', data: [2, 2, 2, 2, 2] }]} xLabels={['a', 'b']} />,
      { columns: 40, rows: 7 },
    );
    const f = t.lastFrame();
    expect(f).toMatch(/[⠁-⣿]/);
    expect(f).toContain('┤');
    expect(f).toContain('└────');
    expect(f).toContain('up');
    expect(f).toContain('flat');
    expect(f.split('\n')[0]).toMatch(/^\s*4 ┤/);
    expect(f.split('\n')[5]).toMatch(/a\s+b/);
  });
});

describe('Stat and KeyValue', () => {
  it('renders a big number, a delta and a trend', () => {
    const t = renderTest(<Stat label="Users" value={1204} delta={-3} deltaLabel="today" trend={[1, 2, 3]} />, { columns: 30, rows: 7 });
    const f = t.lastFrame();
    expect(f).toContain('USERS');
    expect(f).toContain('█');
    expect(f).toContain('▼ −3 today');
    const small = renderTest(<Stat label="Name" value="Quarry" size="md" />, { columns: 20, rows: 2 });
    expect(small.lastFrame()).toContain('Quarry');
  });

  it('falls back to plain text when the value has letters', () => {
    const t = renderTest(<Stat label="Status" value="OK" />, { columns: 20, rows: 3 });
    expect(t.lastFrame()).toContain('OK');
  });

  it('aligns labels left and values right', () => {
    const t = renderTest(<KeyValue width={20} items={[{ label: 'Total', value: '42' }, { label: 'Pages', value: '7', highlight: true }]} dividers />, { columns: 20, rows: 3 });
    const f = t.lastFrame().split('\n');
    expect(f[0]).toMatch(/^Total\s+42$/);
    expect(f[1]).toContain('────');
    expect(t.cell(19, 2)?.bold).toBe(true);
  });
});

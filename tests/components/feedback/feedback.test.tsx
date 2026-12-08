import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Alert, Badge, Box, Callout, EmptyState, ProgressBar, Skeleton, Spinner, SPINNERS, Tag, Text } from '../../../src/index.js';
import { renderTest } from '../../../src/testing/index.js';

describe('ProgressBar', () => {
  it('fills with eighth-block precision and shows the percent', () => {
    const t = renderTest(<ProgressBar value={53} width={10} />, { columns: 20, rows: 1 });
    // 5.3 cells: 5 full + ▎ (2/8 rounds from 0.3*8=2.4).
    expect(t.lastFrame()).toBe('█████▎      53%');
    expect(t.cell(6, 0)?.bg).toBe('#1a1a1a');
  });

  it('renders label and fraction above the bar, and the danger tone in red', () => {
    const t = renderTest(<ProgressBar label="Pages" value={2} max={6} showValue="fraction" width={12} variant="danger" />, { columns: 20, rows: 2 });
    expect(t.lastFrame().split('\n')[0]).toMatch(/^Pages\s+2 \/ 6$/);
    expect(t.cell(0, 1)?.fg).toBe('#ff3b30');
  });

  it('fills its parent when no width is given', () => {
    const t = renderTest(<Box width={20}><ProgressBar value={100} showValue={false} /></Box>, { columns: 30, rows: 1 });
    expect(t.lastFrame()).toBe('█'.repeat(20));
  });

  it('animates the indeterminate segment and stops on unmount', () => {
    const t = renderTest(<ProgressBar indeterminate width={30} loopDuration={300} />, { columns: 30, rows: 1 });
    const a = t.lastFrame();
    expect(a).toContain('█');
    t.advance(120);
    expect(t.lastFrame()).not.toBe(a);
    t.unmount();
  });
});

describe('Spinner', () => {
  it('cycles frames and clears its timer on unmount', () => {
    function App(): ReactNode {
      const [on, setOn] = useState(true);
      return (
        <Box onClick={() => { setOn(false); }}>
          {on ? <Spinner variant="line" interval={20} label="Loading rates…" /> : <Text>gone</Text>}
        </Box>
      );
    }
    const t = renderTest(<App />, { columns: 20, rows: 1 });
    expect(t.lastFrame()).toBe('- Loading rates…');
    t.advance(70);
    expect(SPINNERS.line.frames).toContain(t.lastFrame()[0]);
    expect(t.lastFrame()[0]).not.toBe('-');
    t.click(0, 0);
    expect(t.lastFrame()).toBe('gone');
    t.advance(60);
    expect(t.lastFrame()).toBe('gone');
  });
});

describe('Badge and Tag', () => {
  it('paints variants with theme tokens; danger is red, outline is bordered', () => {
    const t = renderTest(
      <Box flexDirection="column" alignItems="flex-start">
        <Badge>Done</Badge>
        <Badge variant="danger">Failed</Badge>
        <Badge variant="outline">PDF</Badge>
      </Box>,
      { columns: 20, rows: 5 },
    );
    const f = t.lastFrame().split('\n');
    expect(f[0]).toBe(' Done');
    expect(t.cell(0, 0)?.bg).toBe('#1a1a1a');
    expect(t.cell(1, 1)?.fg).toBe('#ff3b30');
    expect(f[2]).toBe('╭─────╮');
    expect(f[3]).toBe('│ PDF │');
  });

  it('colours are overridable', () => {
    const t = renderTest(<Badge color="#123456" bg="#abcdef">x</Badge>, { columns: 5, rows: 1 });
    expect(t.cell(1, 0)?.fg).toBe('#123456');
    expect(t.cell(1, 0)?.bg).toBe('#abcdef');
  });

  it('Tag removes on × click and on Backspace when focused', () => {
    function App(): ReactNode {
      const [tags, setTags] = useState(['one', 'two']);
      return (
        <Box columnGap={1}>
          {tags.map((t) => (
            <Tag key={t} onRemove={() => { setTags((all) => all.filter((x) => x !== t)); }}>
              {t}
            </Tag>
          ))}
        </Box>
      );
    }
    const t = renderTest(<App />, { columns: 30, rows: 1 });
    expect(t.lastFrame()).toBe(' one ×   two ×');
    t.click(5, 0);
    expect(t.lastFrame()).toBe(' two ×');
    t.press('tab');
    expect(t.cell(1, 0)?.bg).toBe('#ffffff');
    t.press('backspace');
    expect(t.lastFrame()).toBe('');
  });
});

describe('Alert and Callout', () => {
  it('renders title, body, icon; error uses the danger edge; × closes', () => {
    let closed = 0;
    const t = renderTest(
      <Alert variant="error" title="Upload failed" onClose={() => { closed++; }} width={40}>
        Try again.
      </Alert>,
      { columns: 40, rows: 4 },
    );
    const f = t.lastFrame();
    expect(f).toContain('✕  Upload failed');
    expect(f).toContain('Try again.');
    expect(t.cell(0, 0)?.fg).toBe('#ff3b30');
    const x = t.find('×');
    if (!x) throw new Error('no close');
    t.click(x.x, x.y);
    t.press('tab', 'enter');
    expect(closed).toBe(2);
  });

  it('Callout uses a left rule', () => {
    const t = renderTest(<Callout title="Note">Body</Callout>, { columns: 20, rows: 2 });
    expect(t.lastFrame()).toBe('┃ i  Note\n┃    Body');
  });
});

describe('Skeleton and EmptyState', () => {
  it('draws placeholder blocks', () => {
    const t = renderTest(<Skeleton width={6} height={2} />, { columns: 10, rows: 2 });
    expect(t.cell(5, 1)?.bg).toBe('#1a1a1a');
    expect(t.cell(6, 1)?.bg).toBe('#000000');
    const l = renderTest(<Box width={10}><Skeleton lines={2} /></Box>, { columns: 10, rows: 3 });
    expect(l.cell(9, 0)?.bg).toBe('#1a1a1a');
    expect(l.cell(9, 1)?.bg).toBe('#000000');
    expect(l.cell(5, 2)?.bg).toBe('#1a1a1a');
    expect(l.cell(7, 2)?.bg).toBe('#000000');
  });

  it('shows title, help and actions', () => {
    const t = renderTest(<EmptyState title="No documents yet" description="Import files to start." actions={<Text>[Import]</Text>} />, { columns: 30, rows: 6 });
    expect(t.lastFrame().split('\n').slice(1, 5)).toEqual(['No documents yet', 'Import files to start.', '', '[Import]']);
    const c = renderTest(<EmptyState compact title="No tools found" />, { columns: 30, rows: 1 });
    expect(c.lastFrame()).toBe(' No tools found');
  });
});

describe('retro defaults', () => {
  it('Spinner defaults to the quadrant scan and has retro variants', () => {
    const t = renderTest(<Spinner label="LOADING" />, { columns: 20, rows: 1 });
    expect(t.lastFrame()).toBe('▖ LOADING');
    t.advance(120);
    expect(t.lastFrame()).toBe('▘ LOADING');
    const s = renderTest(<Spinner variant="scanner" />, { columns: 10, rows: 1 });
    expect(s.lastFrame()).toBe('[=   ]');
    s.advance(SPINNERS.scanner.interval * 3);
    expect(s.lastFrame()).toBe('[   =]');
    for (const v of ['classic', 'scanner', 'ellipsis'] as const) {
      const widths = new Set(SPINNERS[v].frames.map((f) => f.length));
      expect(widths.size).toBe(1);
    }
  });

  it('Spinner, Skeleton and indeterminate ProgressBar hold still under reduced motion', () => {
    const sp = renderTest(<Spinner />, { columns: 5, rows: 1, reducedMotion: true });
    const a = sp.lastFrame();
    sp.advance(1000);
    expect(sp.lastFrame()).toBe(a);
    const sk = renderTest(<Skeleton width={4} animated />, { columns: 5, rows: 1, reducedMotion: true });
    sk.advance(1400);
    expect(sk.cell(0, 0)?.bg).toBe('#1a1a1a');
    sk.advance(700);
    expect(sk.cell(0, 0)?.bg).toBe('#1a1a1a');
    const pb = renderTest(<ProgressBar indeterminate width={30} />, { columns: 30, rows: 1, reducedMotion: true });
    const b = pb.lastFrame();
    expect(b).toContain('█');
    pb.advance(700);
    expect(pb.lastFrame()).toBe(b);
  });

  it('ProgressBar draws the ascii and blocks appearances', () => {
    const a = renderTest(<ProgressBar value={50} width={12} appearance="ascii" showValue={false} />, { columns: 20, rows: 1 });
    expect(a.lastFrame()).toBe('[#####.....]');
    const b = renderTest(<ProgressBar value={30} width={10} appearance="blocks" showValue={false} />, { columns: 20, rows: 1 });
    expect(b.lastFrame()).toBe('███░░░░░░░');
    expect(b.cell(5, 0)?.fg).toBe('#8a8a8a');
    const i = renderTest(<ProgressBar indeterminate width={14} appearance="ascii" loopDuration={600} />, { columns: 20, rows: 1 });
    const first = i.lastFrame();
    expect(first).toMatch(/^\[[#.]{12}\]$/);
    i.advance(200);
    expect(i.lastFrame()).not.toBe(first);
  });

  it('EmptyState speaks in the system voice by default and can show Bit', () => {
    const t = renderTest(<EmptyState />, { columns: 30, rows: 3 });
    expect(t.lastFrame()).toContain('NO DATA.');
    const m = renderTest(<EmptyState title="ERR 404: NOTHING HERE YET" mascot />, { columns: 50, rows: 6 });
    const f = m.lastFrame().split('\n');
    expect(f[1]).toMatch(/^[▀-▟ ]+ERR 404: NOTHING HERE YET$/u);
    const c = renderTest(<EmptyState compact mascot />, { columns: 30, rows: 1 });
    expect(c.lastFrame()).toBe(' NO DATA.');
  });

  it('Alert can mark its tone with a system code', () => {
    const t = renderTest(<Alert variant="success" voice="system" title="Saved" width={30} />, { columns: 30, rows: 3 });
    expect(t.lastFrame()).toContain('OK    Saved');
    const e = renderTest(<Callout variant="error" voice="system" title="Disk full" />, { columns: 30, rows: 1 });
    expect(e.lastFrame()).toBe('┃ ERR   Disk full');
  });
});

import { describe, expect, it, vi } from 'vitest';
import { Box, Link, Text, detectHyperlinks } from '../src/index.js';
import { CellBuffer } from '../src/core/buffer.js';
import { OSC8_CLOSE, osc8Open, sanitizeUrl } from '../src/core/hyperlinks.js';
import { diffFrames } from '../src/core/output.js';
import { renderTest } from '../src/testing/index.js';

const OPEN = '\u001B]8;';
const count = (s: string, sub: string): number => s.split(sub).length - 1;

describe('<Text href>', () => {
  it('stores the link per cell, inherited by spans, without forcing underline', () => {
    const t = renderTest(
      <Text>
        go <Text href="https://example.com">here<Text bold> now</Text></Text>!
      </Text>,
      { columns: 20, rows: 1 },
    );
    expect(t.cell(0, 0)?.href).toBeNull();
    expect(t.cell(3, 0)?.href).toBe('https://example.com');
    expect(t.cell(3, 0)?.underline).toBe(false);
    expect(t.cell(8, 0)?.href).toBe('https://example.com');
    expect(t.cell(8, 0)?.bold).toBe(true);
    expect(t.cell(11, 0)?.href).toBeNull();
  });

  it('keeps the link on wrapped lines', () => {
    const t = renderTest(
      <Box width={6}>
        <Text href="https://a.dev">abc def</Text>
      </Box>,
      { columns: 10, rows: 2 },
    );
    expect(t.lastFrame()).toBe('abc\ndef');
    expect(t.cell(0, 1)?.href).toBe('https://a.dev');
  });

  it('is underlined in SVG and never exported as an escape', () => {
    const t = renderTest(<Text href="https://example.com">link</Text>, { columns: 10, rows: 1 });
    const svg = t.toSVG({ chrome: false });
    expect(svg).toContain('text-decoration="underline"');
    expect(svg).not.toContain('\u001B');
    expect(svg).not.toContain('example.com');
  });

  it('an opaque fill clears links underneath', () => {
    const t = renderTest(
      <Box>
        <Text href="https://x.dev">xxxx</Text>
        <Box position="absolute" left={0} top={0} width={2} height={1} bg="card" />
      </Box>,
      { columns: 6, rows: 1 },
    );
    expect(t.cell(0, 0)?.href).toBeNull();
    expect(t.cell(2, 0)?.href).toBe('https://x.dev');
  });
});

describe('diffFrames hyperlinks', () => {
  function frame(cells: [x: number, text: string, url?: string][], width = 12): CellBuffer {
    const b = new CellBuffer(width, 1);
    for (const [x, text, url] of cells) b.write(x, 0, text, { fg: -1, bg: -1, attrs: 0, link: b.linkId(url) });
    return b;
  }

  it('opens and closes OSC 8 around each linked run', () => {
    const next = frame([[0, 'ab'], [2, 'cd', 'https://a.dev'], [4, 'e'], [5, 'fg', 'https://b.dev']]);
    const out = diffFrames(null, next, 'truecolor', { hyperlinks: true });
    const closes = count(out, OSC8_CLOSE);
    expect(closes).toBe(2);
    expect(count(out, OPEN) - closes).toBe(2);
    expect(out).toContain(`${osc8Open('https://a.dev')}cd${OSC8_CLOSE}`);
    expect(out).toContain(`${osc8Open('https://b.dev')}fg${OSC8_CLOSE}`);
  });

  it('closes an open link before moving the cursor and at the end of the frame', () => {
    const prev = frame([[0, 'aaaaaaaaaaaa']]);
    const next = frame([[0, 'aaaaaaaaaaaa']]);
    next.write(2, 0, 'L', { fg: -1, bg: -1, attrs: 0, link: next.linkId('https://l.dev') });
    next.write(8, 0, 'M', { fg: -1, bg: -1, attrs: 0, link: next.linkId('https://l.dev') });
    const out = diffFrames(prev, next, 'truecolor', { hyperlinks: true });
    const open = osc8Open('https://l.dev');
    expect(out.indexOf(open)).toBeLessThan(out.indexOf('L'));
    expect(out).toContain(`L${OSC8_CLOSE}\u001B[1;9H${open}`);
    expect(out.endsWith(`M${OSC8_CLOSE}\u001B[0m`)).toBe(true);
  });

  it('a link-only change produces a diff; equal links produce none', () => {
    const a = frame([[0, 'ab', 'https://a.dev']]);
    const b = frame([[0, 'ab', 'https://b.dev']]);
    expect(diffFrames(a, frame([[0, 'ab', 'https://a.dev']]), 'truecolor', { hyperlinks: true })).toBe('');
    expect(diffFrames(a, b, 'truecolor', { hyperlinks: true })).toContain(osc8Open('https://b.dev'));
  });

  it('emits no OSC 8 when hyperlinks are off (the default)', () => {
    const next = frame([[0, 'ab', 'https://a.dev']]);
    expect(diffFrames(null, next, 'truecolor')).not.toContain(OPEN);
  });

  it('sanitises URLs so they cannot inject escapes', () => {
    expect(sanitizeUrl('https://x.dev/\u001B]8;;evil\u0007 a b/é')).toBe('https://x.dev/]8;;evil%20a%20b/%C3%A9');
    const next = frame([[0, 'x', 'https://x.dev/\u001B[2J']]);
    const out = diffFrames(null, next, 'truecolor', { hyperlinks: true });
    expect(out).not.toContain('\u001B[2J\u001B\\');
    expect(out).toContain(';https://x.dev/[2J\u001B\\');
  });
});

describe('detectHyperlinks', () => {
  it('allow-lists known terminals and is conservative elsewhere', () => {
    expect(detectHyperlinks({ TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.5.0' })).toBe(true);
    expect(detectHyperlinks({ TERM_PROGRAM: 'iTerm.app', TERM_PROGRAM_VERSION: '3.0.0' })).toBe(false);
    expect(detectHyperlinks({ TERM_PROGRAM: 'vscode', TERM_PROGRAM_VERSION: '1.95.1' })).toBe(true);
    expect(detectHyperlinks({ TERM_PROGRAM: 'WezTerm', TERM_PROGRAM_VERSION: '20240203-110809-5046fc22' })).toBe(true);
    expect(detectHyperlinks({ TERM_PROGRAM: 'ghostty' })).toBe(true);
    expect(detectHyperlinks({ TERM: 'xterm-kitty' })).toBe(true);
    expect(detectHyperlinks({ VTE_VERSION: '7600' })).toBe(true);
    expect(detectHyperlinks({ VTE_VERSION: '0.50.0' })).toBe(false);
    expect(detectHyperlinks({ WT_SESSION: 'x' })).toBe(true);
    expect(detectHyperlinks({ TERM_PROGRAM: 'Apple_Terminal', TERM: 'xterm-256color' })).toBe(false);
    expect(detectHyperlinks({ TERM_PROGRAM: 'ghostty', TMUX: '/tmp/tmux' })).toBe(false);
    expect(detectHyperlinks({ TERM_PROGRAM: 'ghostty' }, false)).toBe(false);
    expect(detectHyperlinks({ TERM: 'dumb' })).toBe(false);
    expect(detectHyperlinks({ TERM_PROGRAM: 'ghostty', NO_COLOR: '1' })).toBe(false);
    expect(detectHyperlinks({ FORCE_HYPERLINK: '1' }, false)).toBe(true);
    expect(detectHyperlinks({ FORCE_HYPERLINK: '0', TERM_PROGRAM: 'ghostty' })).toBe(false);
  });
});

describe('<Link href>', () => {
  it('carries the href; a click without onClick does nothing; onClick still works', () => {
    const t = renderTest(
      <Box gap={2}>
        <Link href="https://yassine.benzriouil.com">Site</Link>
        <Link href="https://yassine.benzriouil.com/x" onClick={vi.fn()}>Other</Link>
      </Box>,
      { columns: 30, rows: 1 },
    );
    expect(t.cell(0, 0)?.href).toBe('https://yassine.benzriouil.com');
    t.click(0, 0);
    t.press('enter');
    expect(t.exited).toBe(false);
    expect(t.focused()).not.toBeNull();
  });

  it('calls onClick with an href too and drops the link when disabled', () => {
    const onClick = vi.fn();
    const t = renderTest(
      <Box gap={2}>
        <Link href="https://a.dev" onClick={onClick}>A</Link>
        <Link href="https://b.dev" disabled>B</Link>
      </Box>,
      { columns: 30, rows: 1 },
    );
    t.click(0, 0);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(t.cell(3, 0)?.href).toBeNull();
  });
});

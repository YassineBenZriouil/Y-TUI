import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { Box, Text } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

function hasXmllint(): boolean {
  try {
    execFileSync('xmllint', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

const app = (
  <Box flexDirection="column" padding={1} gap={1}>
    <Box borderStyle="rounded" borderColor="borderInput" bg="card" paddingX={1} flexDirection="column">
      <Text bold>Card title</Text>
      <Text color="textMuted">Muted &amp; escaped {'<tags>'}</Text>
    </Box>
    <Box borderStyle="double" paddingX={1}>
      <Text color="danger" underline>error</Text>
      <Text> 日本 😀 █▀▄ </Text>
    </Box>
  </Box>
);

describe('toSVG', () => {
  it('produces a well-formed SVG with colours, text runs and vector glyphs', () => {
    const t = renderTest(app, { columns: 30, rows: 10 });
    const svg = t.toSVG({ title: 'demo' });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain('fill="#111111"');
    expect(svg).toContain('font-weight="700"');
    expect(svg).toContain('text-decoration="underline"');
    expect(svg).toContain('fill="#ff3b30"');
    expect(svg).toContain('&lt;tags&gt;');
    expect(svg).toContain('<path');
    expect(svg).toContain('>demo</text>');
    if (hasXmllint()) {
      execFileSync('xmllint', ['--noout', '-'], { input: svg });
    }
  });

  it('can omit the window chrome', () => {
    const t = renderTest(<Text>x</Text>, { columns: 4, rows: 1 });
    const svg = t.toSVG({ chrome: false, fontSize: 10 });
    expect(svg).not.toContain('<circle');
    expect(svg).toContain('width="24"');
  });
});

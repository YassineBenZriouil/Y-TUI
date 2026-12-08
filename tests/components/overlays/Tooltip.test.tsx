import { describe, expect, it } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { Button } from '../../../src/components/controls/index.js';
import { Tooltip } from '../../../src/components/overlays/index.js';
import { at } from '../controls/helpers.js';

describe('Tooltip', () => {
  it('shows on hover after the delay, above the anchor', async () => {
    const t = renderTest(
      <Box padding={5}>
        <Tooltip content="Delete (Ctrl+D)" delay={10}>
          <Button>Trash</Button>
        </Tooltip>
      </Box>,
      { columns: 60, rows: 14 },
    );
    const b = at(t, 'Trash');
    t.hover(b.x, b.y);
    expect(t.lastFrame()).not.toContain('Delete');
    await t.flush(30);
    expect(at(t, 'Delete (Ctrl+D)').y).toBeLessThan(b.y);
    t.hover(0, 0);
    expect(t.lastFrame()).not.toContain('Delete');
  });

  it('shows while the anchor has focus and flips when there is no room', () => {
    const t = renderTest(
      <Box>
        <Tooltip content="Save (Ctrl+S)">
          <Button>Save</Button>
        </Tooltip>
      </Box>,
      { columns: 40, rows: 10 },
    );
    expect(t.lastFrame()).not.toContain('Ctrl+S');
    t.press('tab');
    const tip = at(t, 'Save (Ctrl+S)');
    expect(tip.y).toBeGreaterThan(at(t, 'Save').y);
    t.press('tab');
    t.press('shift+tab');
    expect(t.lastFrame()).toContain('Ctrl+S');
  });
});

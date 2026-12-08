import { describe, expect, it } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { Button } from '../../../src/components/controls/index.js';
import { Tooltip } from '../../../src/components/overlays/index.js';
import { at } from '../controls/helpers.js';

describe('Tooltip', () => {
  it('shows on hover after the delay, above the anchor', () => {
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
    t.advance(30);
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

describe('Tooltip focus tracking', () => {
  it('stays open while focus moves inside the anchor and closes when it leaves', () => {
    const t = renderTest(
      <Box flexDirection="column" padding={4}>
        <Tooltip content="Group tip">
          <Box gap={1}>
            <Button>One</Button>
            <Button>Two</Button>
          </Box>
        </Tooltip>
        <Button>Out</Button>
      </Box>,
      { columns: 60, rows: 14 },
    );
    t.press('tab');
    expect(t.lastFrame()).toContain('Group tip');
    t.press('tab');
    expect(t.lastFrame()).toContain('Group tip');
    t.press('tab');
    expect(t.lastFrame()).not.toContain('Group tip');
  });

  it('closes when the focused element inside the anchor unmounts', () => {
    function App({ show }: { show: boolean }) {
      return (
        <Box padding={4}>
          <Tooltip content="Vanishing tip"><Box gap={1}>{show ? <Button autoFocus>Gone</Button> : null}<Button>Stay</Button></Box></Tooltip>
        </Box>
      );
    }
    const t = renderTest(<App show />, { columns: 60, rows: 14 });
    expect(t.lastFrame()).toContain('Vanishing tip');
    t.rerender(<App show={false} />);
    expect(t.lastFrame()).not.toContain('Vanishing tip');
  });

  it('keeps its hover delay under reduced motion (a timer, not motion)', () => {
    const t = renderTest(
      <Box padding={5}>
        <Tooltip content="Delete (Ctrl+D)" delay={300}>
          <Button>Trash</Button>
        </Tooltip>
      </Box>,
      { columns: 60, rows: 14, reducedMotion: true },
    );
    const b = at(t, 'Trash');
    t.hover(b.x, b.y);
    t.advance(299);
    expect(t.lastFrame()).not.toContain('Delete');
    t.advance(1);
    expect(t.lastFrame()).toContain('Delete (Ctrl+D)');
  });
});

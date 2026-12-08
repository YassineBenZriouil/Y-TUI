import { describe, expect, it } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Text } from '../../../src/primitives/Text.js';
import { Box } from '../../../src/primitives/Box.js';
import { Button } from '../../../src/components/controls/index.js';
import { useInput } from '../../../src/hooks/hooks.js';
import { ToastProvider, useToast } from '../../../src/components/overlays/index.js';
import { at, cellAt } from '../controls/helpers.js';

function Trigger() {
  const toast = useToast();
  useInput((e) => {
    if (e.key === 's') toast.success('Saved invoices.xlsx');
    if (e.key === 'e') toast.error("Couldn't read the folder");
    if (e.key === 'u') toast.show({ message: 'Deleted 4 documents', action: { label: 'Undo', onClick: () => { toast.show('Restored'); } } });
  });
  return <Text>app</Text>;
}

describe('Toast', () => {
  it('shows toasts that auto-dismiss, and keeps errors until dismissed', () => {
    const t = renderTest(
      <ToastProvider duration={20}>
        <Trigger />
      </ToastProvider>,
      { columns: 60, rows: 12 },
    );
    t.press('s');
    expect(t.lastFrame()).toContain('Saved invoices.xlsx');
    t.press('e');
    const mark = at(t, '✕');
    expect(cellAt(t, mark.x, mark.y).fg).toBe('#ff3b30');
    t.advance(60);
    expect(t.lastFrame()).not.toContain('Saved invoices.xlsx');
    expect(t.lastFrame()).toContain("Couldn't read the folder");
    const x = at(t, '×');
    t.click(x.x, x.y);
    expect(t.lastFrame()).not.toContain("Couldn't read");
  });

  it('runs an action and stacks at the bottom', () => {
    const t = renderTest(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
      { columns: 60, rows: 12 },
    );
    t.press('u');
    const undo = at(t, 'Undo');
    expect(undo.y).toBeGreaterThan(6);
    t.click(undo.x, undo.y);
    expect(t.lastFrame()).not.toContain('Deleted 4 documents');
    expect(t.lastFrame()).toContain('Restored');
  });

  it('pauses while hovered', () => {
    const t = renderTest(
      <ToastProvider duration={20}>
        <Trigger />
      </ToastProvider>,
      { columns: 60, rows: 12 },
    );
    t.press('s');
    const p = at(t, 'Saved');
    t.hover(p.x, p.y);
    t.advance(60);
    expect(t.lastFrame()).toContain('Saved');
    t.hover(0, 0);
    t.advance(60);
    expect(t.lastFrame()).not.toContain('Saved');
  });

  it('keeps app focus when a toast is dismissed by click or keyboard', () => {
    const t = renderTest(
      <ToastProvider>
        <Box flexDirection="column">
          <Button autoFocus>Main</Button>
          <Trigger />
        </Box>
      </ToastProvider>,
      { columns: 60, rows: 14 },
    );
    const main = t.focused();
    expect(main).not.toBeNull();
    t.press('e');
    const x = at(t, '×');
    t.click(x.x, x.y);
    expect(t.focused()).toBe(main);
    t.press('e');
    t.press('tab');
    expect(t.focused()).not.toBe(main);
    t.press('enter');
    expect(t.lastFrame()).not.toContain("Couldn't read");
    expect(t.focused()).toBe(main);
  });

  it('restarts the timer of a toast replaced by id, and still dismisses under reduced motion', () => {
    function Replace() {
      const toast = useToast();
      useInput((e) => {
        if (e.key === 'r') toast.show({ id: 'sync', message: `Synced ${e.text}` });
      });
      return <Text>app</Text>;
    }
    const t = renderTest(
      <ToastProvider duration={100}>
        <Replace />
      </ToastProvider>,
      { columns: 60, rows: 12 },
    );
    t.press('r');
    t.advance(80);
    t.press('r');
    t.advance(80);
    expect(t.lastFrame()).toContain('Synced');
    t.advance(30);
    expect(t.lastFrame()).not.toContain('Synced');

    const r = renderTest(
      <ToastProvider duration={100}>
        <Trigger />
      </ToastProvider>,
      { columns: 60, rows: 12, reducedMotion: true },
    );
    r.press('s');
    expect(r.lastFrame()).toContain('Saved invoices.xlsx');
    r.advance(100);
    expect(r.lastFrame()).not.toContain('Saved invoices.xlsx');
  });

  it('speaks in system codes and types messages out when asked', () => {
    const t = renderTest(
      <ToastProvider voice="system" typed typeSpeed={10}>
        <Trigger />
      </ToastProvider>,
      { columns: 60, rows: 12 },
    );
    t.press('e');
    expect(t.lastFrame()).toContain('ERR');
    expect(t.lastFrame()).not.toContain("Couldn't read the folder");
    t.advance(10 * 30);
    expect(t.lastFrame()).toContain("ERR  Couldn't read the folder");
    const r = renderTest(
      <ToastProvider voice="system" typed>
        <Trigger />
      </ToastProvider>,
      { columns: 60, rows: 12, reducedMotion: true },
    );
    r.press('s');
    expect(r.lastFrame()).toContain('OK   Saved invoices.xlsx');
  });
});

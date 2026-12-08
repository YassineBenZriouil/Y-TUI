import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, Modal, Portal, Text, useInput } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

function Item({ id }: { id: string }): ReactNode {
  return (
    <Box id={id} focusable>
      <Text>{id}</Text>
    </Box>
  );
}

/** A hand-rolled dialog whose key handler lives in the component that renders the trap. */
function Dialog({ name, log, onClose, children }: { name: string; log: string[]; onClose: () => void; children?: ReactNode }): ReactNode {
  useInput((e) => {
    log.push(`${name}:${e.type === 'paste' ? `paste:${e.text}` : e.key}`);
    if (e.key === 'escape') {
      e.stopPropagation();
      onClose();
    }
  });
  return (
    <Portal>
      <Box trapFocus flexDirection="column">
        <Item id={`${name}-item`} />
        {children}
      </Box>
    </Portal>
  );
}

describe('useInput under focus traps', () => {
  function App({ log }: { log: string[] }): ReactNode {
    const [outer, setOuter] = useState(false);
    const [inner, setInner] = useState(false);
    useInput((e) => {
      log.push(`app:${e.type === 'paste' ? `paste:${e.text}` : e.key}`);
      if (e.key === 'o') setOuter(true);
      if (e.key === 'i') setInner(true);
    });
    useInput(
      (e) => {
        log.push(`global:${e.key}`);
        if (e.key === 'i') setInner(true);
      },
      { global: true },
    );
    return (
      <Box flexDirection="column">
        <Item id="bg" />
        {outer ? (
          <Dialog name="outer" log={log} onClose={() => { setOuter(false); }}>
            {inner ? <Dialog name="inner" log={log} onClose={() => { setInner(false); }} /> : null}
          </Dialog>
        ) : null}
      </Box>
    );
  }

  it('hides keys from handlers registered before the active trap; global handlers still run', () => {
    const log: string[] = [];
    const t = renderTest(<App log={log} />, { columns: 20, rows: 6 });
    t.press('x');
    expect(log).toEqual(['global:x', 'app:x']);
    log.length = 0;
    t.press('o');
    expect(t.focused()?.id).toBe('outer-item');
    log.length = 0;
    t.press('x');
    // Newest first: the dialog, then the (older) global handler; the app is skipped.
    expect(log).toEqual(['outer:x', 'global:x']);
  });

  it('nested traps: only the innermost dialog and global handlers hear keys', () => {
    const log: string[] = [];
    const t = renderTest(<App log={log} />, { columns: 20, rows: 6 });
    t.press('o', 'i');
    expect(t.focused()?.id).toBe('inner-item');
    log.length = 0;
    t.press('x');
    expect(log).toEqual(['inner:x', 'global:x']);
    log.length = 0;
    t.press('escape');
    expect(log).toEqual(['inner:escape']);
    expect(t.focused()?.id).toBe('outer-item');
    log.length = 0;
    t.press('escape');
    expect(log).toEqual(['outer:escape']);
    expect(t.focused()).toBeNull(); // nothing was focused before the dialog opened
    log.length = 0;
    t.press('x');
    expect(log).toEqual(['global:x', 'app:x']);
  });

  it('scopes paste the same way', () => {
    const log: string[] = [];
    const t = renderTest(<App log={log} />, { columns: 20, rows: 6 });
    t.press('o');
    log.length = 0;
    t.paste('hi');
    expect(log).toEqual(['outer:paste:hi', 'global:paste']);
  });

  it('the Modal component: background shortcuts stay quiet, Esc closes it', () => {
    const log: string[] = [];
    function Screen(): ReactNode {
      const [open, setOpen] = useState(false);
      useInput((e) => {
        log.push(e.key);
        if (e.key === 'm') setOpen(true);
      });
      return (
        <Box flexDirection="column">
          <Text>screen</Text>
          <Modal open={open} title="Dialog" onClose={() => { setOpen(false); }}>
            <Item id="inside" />
          </Modal>
        </Box>
      );
    }
    const t = renderTest(<Screen />, { columns: 70, rows: 16 });
    t.press('m');
    expect(t.lastFrame()).toContain('Dialog');
    t.press('x', 'q');
    expect(log).toEqual(['m']);
    t.press('escape');
    expect(t.lastFrame()).not.toContain('Dialog');
    t.press('x');
    expect(log).toEqual(['m', 'x']);
  });
});

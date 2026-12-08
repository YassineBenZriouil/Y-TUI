import { describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { Text } from '../../../src/primitives/Text.js';
import { useInput } from '../../../src/hooks/hooks.js';
import { Button, Select, TextInput } from '../../../src/components/controls/index.js';
import { Modal } from '../../../src/components/overlays/index.js';
import { at } from '../controls/helpers.js';

function App({ onAppKey }: { onAppKey?: (k: string) => void }) {
  const [open, setOpen] = useState(false);
  useInput((e) => onAppKey?.(e.key));
  return (
    <Box flexDirection="column" padding={1}>
      <Button autoFocus onClick={() => { setOpen(true); }}>Open</Button>
      <Button>Other</Button>
      <Modal
        open={open}
        title="Rename"
        onClose={() => { setOpen(false); }}
        actions={
          <>
            <Button variant="ghost" onClick={() => { setOpen(false); }}>Cancel</Button>
            <Button variant="primary">Save</Button>
          </>
        }
      >
        <TextInput label="Name" defaultValue="draft" />
        <Select options={['One', 'Two', 'Three']} defaultValue="One" />
      </Modal>
    </Box>
  );
}

describe('Modal', () => {
  it('opens, traps focus, closes on Esc and restores focus', () => {
    const t = renderTest(<App />, { columns: 70, rows: 24 });
    t.press('enter');
    expect(t.lastFrame()).toContain('Rename');
    // Let the power-on entrance finish so the body is on screen.
    t.advance(200);
    // First focusable inside (the text field) has focus: typing edits it.
    t.type('X');
    expect(t.lastFrame()).toContain('draftX');
    for (let i = 0; i < 6; i++) t.press('tab');
    expect(t.lastFrame()).toContain('Rename');
    t.press('escape');
    expect(t.lastFrame()).not.toContain('Rename');
    t.press('enter');
    expect(t.lastFrame()).toContain('Rename');
  });

  it('closes on a scrim click but not on press-inside / release-outside', () => {
    const t = renderTest(<App />, { columns: 70, rows: 24 });
    t.press('enter');
    const title = at(t, 'Rename');
    t.mouseDown(title.x, title.y);
    t.mouseUp(1, 22);
    expect(t.lastFrame()).toContain('Rename');
    t.click(1, 22);
    expect(t.lastFrame()).not.toContain('Rename');
  });

  it('Esc inside an open Select closes only the dropdown', () => {
    const onAppKey = vi.fn();
    const t = renderTest(<App onAppKey={onAppKey} />, { columns: 70, rows: 24 });
    t.press('enter');
    t.press('tab');
    t.press('enter');
    expect(t.lastFrame()).toContain('Three');
    // The menu paints above the dialog.
    const three = at(t, 'Three');
    t.click(three.x, three.y);
    expect(t.lastFrame()).not.toContain('Two');
    expect(t.lastFrame()).toContain('Rename');
    t.press('enter', 'escape');
    expect(t.lastFrame()).toContain('Rename');
    expect(t.lastFrame()).not.toContain('Two');
    t.press('escape');
    expect(t.lastFrame()).not.toContain('Rename');
  });

  it('a click outside an open Select closes only the menu', () => {
    const t = renderTest(<App />, { columns: 70, rows: 24 });
    t.press('enter', 'tab', 'enter');
    expect(t.lastFrame()).toContain('Three');
    t.click(1, 22);
    expect(t.lastFrame()).not.toContain('Three');
    expect(t.lastFrame()).toContain('Rename');
  });

  it('closes from the × button', () => {
    const onClose = vi.fn();
    const t = renderTest(<Modal title="Hi" onClose={onClose}><Text>Body</Text></Modal>, { columns: 60, rows: 20 });
    const x = at(t, '×');
    t.click(x.x, x.y);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('powers on from a one-line strip, with focus and keys live from the first frame', () => {
    const t = renderTest(<App />, { columns: 70, rows: 24 });
    t.press('enter');
    expect(t.lastFrame()).toContain('Rename');
    expect(t.lastFrame()).not.toContain('Cancel');
    t.type('X');
    t.advance(90);
    const mid = t.lastFrame();
    t.advance(90);
    const end = t.lastFrame();
    expect(end).toContain('draftX');
    expect(end).toContain('Cancel');
    expect(mid).not.toBe(end);
    // Borders stay whole while it grows.
    expect(mid.match(/╭─+╮/g)?.length).toBeGreaterThan(0);
  });

  it('opens at full height under reduced motion or with powerOn={false}', () => {
    const reduced = renderTest(<App />, { columns: 70, rows: 24, reducedMotion: true });
    reduced.press('enter');
    expect(reduced.lastFrame()).toContain('Cancel');
    const off = renderTest(<Modal title="Hi" powerOn={false} actions={<Button>OK</Button>}><Text>Body</Text></Modal>, { columns: 60, rows: 20 });
    expect(off.lastFrame()).toContain('Body');
    expect(off.lastFrame()).toContain('OK');
  });
});

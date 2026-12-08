/**
 * Smoke test: builds the kind of components later phases need (Button,
 * Modal, scrolling List, anchored Dropdown) from public exports only.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  Box,
  Portal,
  Text,
  measureElement,
  useFocus,
  useHover,
  useInput,
  useTerminalSize,
  type LayoutRect,
  type YElement,
} from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

function Button({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }): ReactNode {
  const { isFocused, focusProps } = useFocus({ disabled });
  const [hovered, hoverProps] = useHover();
  const [pressed, setPressed] = useState(false);
  const state = disabled ? 'disabled' : pressed ? 'pressed' : isFocused ? 'focused' : hovered ? 'hover' : 'idle';
  return (
    <Box
      {...focusProps}
      {...hoverProps}
      onMouseDown={() => { setPressed(true); }}
      onMouseUp={() => { setPressed(false); }}
      onClick={onPress}
      borderStyle="rounded"
      borderColor={isFocused ? 'focusRing' : 'borderInput'}
      bg={pressed ? 'active' : hovered ? 'hover' : undefined}
      paddingX={1}
    >
      <Text color={disabled ? 'textDisabled' : 'text'}>
        {label}:{state}
      </Text>
    </Box>
  );
}

function Modal({ onClose, children }: { onClose: () => void; children: ReactNode }): ReactNode {
  useInput((e) => {
    if (e.key === 'escape') {
      e.stopPropagation();
      onClose();
    }
    // Swallow everything else so background shortcuts do not fire.
    e.stopPropagation();
  });
  return (
    <Portal zIndex={10}>
      <Box width="100%" height="100%" bg="scrim" justifyContent="center" alignItems="center">
        <Box trapFocus bg="elevated" borderStyle="rounded" flexDirection="column" paddingX={1}>
          {children}
        </Box>
      </Box>
    </Portal>
  );
}

function List({ items, height }: { items: string[]; height: number }): ReactNode {
  const [top, setTop] = useState(0);
  const [selected, setSelected] = useState(0);
  const { focusProps } = useFocus({ autoFocus: true });
  const max = Math.max(0, items.length - height);
  const select = (i: number): void => {
    const next = Math.max(0, Math.min(items.length - 1, i));
    setSelected(next);
    setTop((t) => (next < t ? next : next >= t + height ? next - height + 1 : t));
  };
  return (
    <Box
      {...focusProps}
      height={height}
      overflow="hidden"
      flexDirection="column"
      scrollTop={top}
      onWheel={(e) => { setTop((t) => Math.max(0, Math.min(max, t + e.deltaY))); }}
      onKeyDown={(e) => {
        if (e.key === 'down') select(selected + 1);
        if (e.key === 'up') select(selected - 1);
      }}
    >
      {items.map((item, i) => (
        <Box key={item} bg={i === selected ? 'selection' : undefined} onClick={() => { select(i); }}>
          <Text>{item}</Text>
        </Box>
      ))}
    </Box>
  );
}

function Dropdown(): ReactNode {
  const anchor = useRef<YElement>(null);
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<LayoutRect | null>(null);
  const size = useTerminalSize();
  return (
    <Box flexDirection="column">
      <Box ref={anchor} marginLeft={3} marginTop={1} onClick={() => { setRect(measureElement(anchor.current)); setOpen((o) => !o); }} onLayout={setRect}>
        <Text>choose ▾</Text>
      </Box>
      {open && rect ? (
        <Portal>
          <Box position="absolute" left={rect.x} top={Math.min(rect.y + rect.height, size.rows - 2)} borderStyle="single" pointerEvents="auto">
            <Text>opt</Text>
          </Box>
        </Portal>
      ) : null}
    </Box>
  );
}

describe('component authoring smoke test', () => {
  it('Button: hover, pressed, focus, Enter/Space activation, disabled', () => {
    let presses = 0;
    const t = renderTest(
      <Box>
        <Button label="ok" onPress={() => { presses++; }} />
        <Button label="no" disabled onPress={() => { presses += 100; }} />
      </Box>,
      { columns: 30, rows: 3 },
    );
    expect(t.lastFrame()).toContain('ok:idle');
    t.hover(2, 1);
    expect(t.lastFrame()).toContain('ok:hover');
    t.mouseDown(2, 1);
    expect(t.lastFrame()).toContain('ok:pressed');
    t.mouseUp(2, 1);
    expect(presses).toBe(1);
    expect(t.lastFrame()).toContain('ok:focused');
    t.press('enter', 'space');
    expect(presses).toBe(3);
    t.press('tab');
    // The disabled button is skipped: Tab wraps back to the only enabled one.
    expect(t.lastFrame()).toContain('ok:focused');
    const no = t.find('no:disabled');
    if (no) t.click(no.x, no.y);
    expect(presses).toBe(3);
  });

  it('Modal: traps focus, restores it, closes on Esc and blocks background shortcuts', () => {
    const log: string[] = [];
    function App(): ReactNode {
      const [open, setOpen] = useState(false);
      useInput((e) => {
        if (e.key === 'x') log.push('background-x');
      });
      return (
        <Box flexDirection="column">
          <Button label="open" onPress={() => { setOpen(true); }} />
          {open ? (
            <Modal onClose={() => { setOpen(false); }}>
              <Button label="a" onPress={() => undefined} />
              <Button label="b" onPress={() => undefined} />
            </Modal>
          ) : null}
        </Box>
      );
    }
    const t = renderTest(<App />, { columns: 30, rows: 12 });
    t.press('tab', 'enter');
    expect(t.lastFrame()).toContain('a:focused');
    t.press('x');
    expect(log).toEqual([]);
    t.press('tab', 'tab');
    expect(t.lastFrame()).toContain('a:focused');
    t.press('escape');
    expect(t.lastFrame()).not.toContain('a:');
    expect(t.lastFrame()).toContain('open:focused');
    t.press('x');
    expect(log).toEqual(['background-x']);
  });

  it('List: keyboard selection scrolls, wheel scrolls, click selects', () => {
    const items = Array.from({ length: 10 }, (_, i) => `item${i}`);
    const t = renderTest(<List items={items} height={3} />, { columns: 10, rows: 3 });
    expect(t.lastFrame()).toBe('item0\nitem1\nitem2');
    t.press('down', 'down', 'down');
    expect(t.lastFrame()).toBe('item1\nitem2\nitem3');
    expect(t.cell(0, 2)?.bg).toBe('#4a4a4a');
    t.wheel(0, 0, 3);
    expect(t.lastFrame()).toBe('item4\nitem5\nitem6');
    t.click(0, 1);
    expect(t.cell(0, 1)?.bg).toBe('#4a4a4a');
  });

  it('Dropdown: anchors overlay content to an element rect', () => {
    const t = renderTest(<Dropdown />, { columns: 20, rows: 8 });
    const anchor = t.find('choose');
    expect(anchor).toEqual({ x: 3, y: 1 });
    t.click(4, 1);
    expect(t.find('opt')).toEqual({ x: 4, y: 3 });
  });

  it('onLayout reports sizes so components can adapt', () => {
    function Measured(): ReactNode {
      const [w, setW] = useState(0);
      return (
        <Box width="50%" onLayout={(r) => { setW(r.width); }}>
          <Text>w={w}</Text>
        </Box>
      );
    }
    const t = renderTest(<Measured />, { columns: 40, rows: 1 });
    expect(t.lastFrame()).toBe('w=20');
    t.resize(60, 1);
    expect(t.lastFrame()).toBe('w=30');
  });

  it('timers update the UI after flush()', async () => {
    function Clock(): ReactNode {
      const [n, setN] = useState(0);
      useEffect(() => {
        const id = setTimeout(() => { setN(1); }, 5);
        return () => { clearTimeout(id); };
      }, []);
      return <Text>tick {n}</Text>;
    }
    const t = renderTest(<Clock />, { columns: 10, rows: 1 });
    expect(t.lastFrame()).toBe('tick 0');
    await t.flush(20);
    expect(t.lastFrame()).toBe('tick 1');
  });
});

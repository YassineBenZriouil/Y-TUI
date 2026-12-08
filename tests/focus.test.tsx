import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, Portal, Text, useFocus, useFocusManager, useInput, type FocusEvent, type FocusManagerApi, type YElement } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

function Item({ id, autoFocus, tabIndex, disabled }: { id: string; autoFocus?: boolean; tabIndex?: number; disabled?: boolean }): ReactNode {
  const { isFocused, focusProps } = useFocus({ id, ...(autoFocus ? { autoFocus } : {}), ...(tabIndex !== undefined ? { tabIndex } : {}), ...(disabled ? { disabled } : {}) });
  return (
    <Box {...focusProps}>
      <Text>{isFocused ? `[${id}]` : ` ${id} `}</Text>
    </Box>
  );
}

describe('focus', () => {
  it('Tab and Shift+Tab cycle in tree order and wrap around', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Item id="a" />
        <Item id="b" />
        <Item id="c" />
      </Box>,
      { columns: 5, rows: 3 },
    );
    expect(t.focused()).toBeNull();
    t.press('tab');
    expect(t.focused()?.id).toBe('a');
    expect(t.lastFrame()).toBe('[a]\n b\n c');
    t.press('tab', 'tab');
    expect(t.focused()?.id).toBe('c');
    t.press('tab');
    expect(t.focused()?.id).toBe('a');
    t.press('shift+tab');
    expect(t.focused()?.id).toBe('c');
  });

  it('honours tabIndex order, -1 and disabled', () => {
    const t = renderTest(
      <Box>
        <Item id="a" />
        <Item id="b" tabIndex={2} />
        <Item id="c" tabIndex={1} />
        <Item id="d" tabIndex={-1} />
        <Item id="e" disabled />
      </Box>,
      { columns: 20, rows: 1 },
    );
    const order: string[] = [];
    for (let i = 0; i < 4; i++) {
      t.press('tab');
      order.push(t.focused()?.id ?? '');
    }
    expect(order).toEqual(['c', 'b', 'a', 'c']);
  });

  it('autoFocus focuses on mount; click focuses the nearest focusable ancestor', () => {
    const t = renderTest(
      <Box flexDirection="column">
        <Item id="a" />
        <Item id="b" autoFocus />
        <Item id="d" tabIndex={-1} />
      </Box>,
      { columns: 5, rows: 3 },
    );
    expect(t.focused()?.id).toBe('b');
    t.click(1, 0);
    expect(t.focused()?.id).toBe('a');
    t.click(1, 2);
    expect(t.focused()?.id).toBe('d');
  });

  it('useFocusManager focuses by id, cycles and blurs; onFocus/onBlur fire', () => {
    const log: string[] = [];
    let api: FocusManagerApi | undefined;
    function Probe(): ReactNode {
      api = useFocusManager();
      return <Text>focused:{api.focused?.id ?? 'none'}</Text>;
    }
    const t = renderTest(
      <Box flexDirection="column">
        <Box id="x" focusable onFocus={() => log.push('focus-x')} onBlur={(e) => log.push(`blur-x->${e.relatedTarget?.id ?? 'null'}`)}>
          <Text>x</Text>
        </Box>
        <Box id="y" focusable>
          <Text>y</Text>
        </Box>
        <Probe />
      </Box>,
      { columns: 12, rows: 3 },
    );
    t.act(() => {
      api?.focus('x');
    });
    expect(t.lastFrame()).toContain('focused:x');
    t.act(() => {
      api?.focusNext();
    });
    expect(t.lastFrame()).toContain('focused:y');
    t.act(() => {
      api?.blur();
    });
    expect(t.lastFrame()).toContain('focused:none');
    expect(log).toEqual(['focus-x', 'blur-x->y']);
    t.act(() => {
      expect(api?.focus('missing')).toBe(false);
    });
  });

  it('drops focus when the focused element unmounts', () => {
    function App({ show }: { show: boolean }): ReactNode {
      return <Box>{show ? <Item id="a" autoFocus /> : null}</Box>;
    }
    const t = renderTest(<App show />, { columns: 5, rows: 1 });
    expect(t.focused()?.id).toBe('a');
    t.rerender(<App show={false} />);
    expect(t.focused()).toBeNull();
  });
});

describe('focus traps', () => {
  function Modal({ onClose }: { onClose: () => void }): ReactNode {
    useInput((e) => {
      if (e.key === 'escape') {
        e.stopPropagation();
        onClose();
      }
    });
    return (
      <Portal>
        <Box trapFocus flexDirection="column" borderStyle="rounded">
          <Item id="m1" />
          <Item id="m2" />
        </Box>
      </Portal>
    );
  }

  function App(): ReactNode {
    const [open, setOpen] = useState(false);
    return (
      <Box flexDirection="column">
        <Box id="open" focusable autoFocus onClick={() => { setOpen(true); }}>
          <Text>open</Text>
        </Box>
        <Item id="other" />
        {open ? <Modal onClose={() => { setOpen(false); }} /> : null}
      </Box>
    );
  }

  it('moves focus into the trap, keeps Tab inside, and restores focus on close', () => {
    const t = renderTest(<App />, { columns: 20, rows: 8 });
    expect(t.focused()?.id).toBe('open');
    t.press('enter');
    expect(t.focused()?.id).toBe('m1');
    t.press('tab');
    expect(t.focused()?.id).toBe('m2');
    t.press('tab');
    expect(t.focused()?.id).toBe('m1');
    t.press('shift+tab');
    expect(t.focused()?.id).toBe('m2');
    // Programmatic or click focus outside the trap is refused.
    const outside = t.find('other');
    if (outside) t.click(outside.x, outside.y);
    expect(t.focused()?.id).toBe('m2');
    t.press('escape');
    expect(t.lastFrame()).not.toContain('m1');
    expect(t.focused()?.id).toBe('open');
    t.press('tab');
    expect(t.focused()?.id).toBe('other');
  });

  it('nested traps restore to the outer trap', () => {
    function Nested({ inner }: { inner: boolean }): ReactNode {
      return (
        <Box flexDirection="column">
          <Item id="root" autoFocus />
          <Box trapFocus flexDirection="column">
            <Item id="o1" />
            {inner ? (
              <Box trapFocus>
                <Item id="i1" />
              </Box>
            ) : null}
          </Box>
        </Box>
      );
    }
    const t = renderTest(<Nested inner={false} />, { columns: 10, rows: 4 });
    expect(t.focused()?.id).toBe('o1');
    t.rerender(<Nested inner />);
    expect(t.focused()?.id).toBe('i1');
    t.press('tab');
    expect(t.focused()?.id).toBe('i1');
    t.rerender(<Nested inner={false} />);
    expect(t.focused()?.id).toBe('o1');
  });
});

describe('contains, focusin and focusout', () => {
  it('YElement.contains follows the host tree and includes the element itself', () => {
    let outer: YElement | null = null;
    let inner: YElement | null = null;
    let other: YElement | null = null;
    function App(): ReactNode {
      return (
        <Box flexDirection="column">
          <Box ref={(el) => { outer = el; }}>
            <Box ref={(el) => { inner = el; }} />
          </Box>
          <Box ref={(el) => { other = el; }} />
        </Box>
      );
    }
    renderTest(<App />, { columns: 5, rows: 3 });
    const o = outer as YElement | null;
    const i = inner as YElement | null;
    expect(o?.contains(i)).toBe(true);
    expect(o?.contains(o)).toBe(true);
    expect(i?.contains(o)).toBe(false);
    expect(o?.contains(other)).toBe(false);
    expect(o?.contains(null)).toBe(false);
  });

  it('fires blur, focusout, focus, focusin in order; focusin/out bubble with relatedTarget', () => {
    const log: string[] = [];
    const name = (el: YElement | null): string => el?.id ?? 'null';
    const on = (tag: string) => ({
      onFocusIn: (e: FocusEvent) => log.push(`${tag}.focusin ${name(e.target)} from ${name(e.relatedTarget)}`),
      onFocusOut: (e: FocusEvent) => log.push(`${tag}.focusout ${name(e.target)} to ${name(e.relatedTarget)}`),
    });
    const t = renderTest(
      <Box id="root" flexDirection="column" {...on('root')}>
        <Box id="groupA" flexDirection="column" {...on('groupA')}>
          <Box id="a1" focusable onFocus={() => log.push('a1.focus')} onBlur={() => log.push('a1.blur')}><Text>a1</Text></Box>
          <Box id="a2" focusable><Text>a2</Text></Box>
        </Box>
        <Box id="b1" focusable onFocus={() => log.push('b1.focus')}><Text>b1</Text></Box>
      </Box>,
      { columns: 5, rows: 3 },
    );
    t.press('tab');
    expect(log).toEqual(['a1.focus', 'groupA.focusin a1 from null', 'root.focusin a1 from null']);
    log.length = 0;
    t.press('tab');
    expect(log).toEqual([
      'a1.blur',
      'groupA.focusout a1 to a2',
      'root.focusout a1 to a2',
      'groupA.focusin a2 from a1',
      'root.focusin a2 from a1',
    ]);
    log.length = 0;
    t.press('tab');
    expect(log).toEqual(['groupA.focusout a2 to b1', 'root.focusout a2 to b1', 'b1.focus', 'root.focusin b1 from a2']);
  });

  it('stopPropagation stops focusin bubbling; currentTarget is the listening box', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box id="outer" onFocusIn={() => log.push('outer')}>
        <Box
          id="inner"
          onFocusIn={(e) => {
            log.push(`inner:${e.currentTarget?.id ?? ''}`);
            e.stopPropagation();
          }}
        >
          <Box id="x" focusable><Text>x</Text></Box>
        </Box>
      </Box>,
      { columns: 5, rows: 1 },
    );
    t.press('tab');
    expect(log).toEqual(['inner:inner']);
  });

  it('fires focusout on the surviving ancestors when the focused element unmounts', () => {
    const log: string[] = [];
    function App({ show }: { show: boolean }): ReactNode {
      return (
        <Box id="wrap" onFocusOut={(e) => log.push(`out ${e.target?.id ?? ''} to ${e.relatedTarget?.id ?? 'null'}`)}>
          {show ? <Item id="gone" autoFocus /> : null}
        </Box>
      );
    }
    const t = renderTest(<App show />, { columns: 8, rows: 1 });
    expect(t.focused()?.id).toBe('gone');
    t.rerender(<App show={false} />);
    expect(t.focused()).toBeNull();
    expect(log).toEqual(['out gone to null']);
  });
});

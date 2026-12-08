import { useState, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Box, Portal, Text, useHover, useInput, type KeyEvent, type MouseEvent, type WheelEvent } from '../src/index.js';
import { renderTest } from '../src/testing/index.js';

describe('mouse events', () => {
  it('clicks bubble from the deepest box to its ancestors', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box onClick={(e) => log.push(`outer:${e.target?.id ?? ''}:${e.currentTarget?.id ?? ''}`)} id="outer" padding={1}>
        <Box id="inner" onClick={(e) => log.push(`inner:${e.localX},${e.localY}`)}>
          <Text>click</Text>
        </Box>
      </Box>,
      { columns: 10, rows: 3 },
    );
    t.click(3, 1);
    expect(log).toEqual(['inner:2,0', 'outer:inner:outer']);
    log.length = 0;
    t.click(0, 0);
    expect(log).toEqual(['outer:outer:outer']);
  });

  it('stopPropagation stops bubbling', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box onClick={() => log.push('outer')}>
        <Box onClick={(e) => { log.push('inner'); e.stopPropagation(); }}>
          <Text>x</Text>
        </Box>
      </Box>,
      { columns: 5, rows: 1 },
    );
    t.click(0, 0);
    expect(log).toEqual(['inner']);
  });

  it('fires mousedown, mouseup then click; click needs press and release on the same element', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box>
        <Box width={3} onMouseDown={() => log.push('down-a')} onMouseUp={() => log.push('up-a')} onClick={() => log.push('click-a')}>
          <Text>a</Text>
        </Box>
        <Box width={3} onMouseUp={() => log.push('up-b')} onClick={() => log.push('click-b')}>
          <Text>b</Text>
        </Box>
      </Box>,
      { columns: 6, rows: 1 },
    );
    t.click(0, 0);
    expect(log).toEqual(['down-a', 'up-a', 'click-a']);
    log.length = 0;
    t.mouseDown(0, 0);
    t.mouseUp(4, 0);
    expect(log).toEqual(['down-a', 'up-b']);
  });

  it('reports buttons and modifiers', () => {
    const seen: MouseEvent[] = [];
    const t = renderTest(
      <Box width={4} height={1} onMouseDown={(e) => seen.push(e)} />,
      { columns: 4, rows: 1 },
    );
    t.mouseDown(1, 0, { button: 'right', shift: true, ctrl: true });
    expect(seen[0]).toMatchObject({ button: 'right', shift: true, ctrl: true, x: 1, y: 0 });
  });

  it('tracks hover with enter/leave on the whole ancestor chain', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box>
        <Box id="a" width={3} onMouseEnter={() => log.push('enter-a')} onMouseLeave={() => log.push('leave-a')}>
          <Box id="a1" width={1} onMouseEnter={() => log.push('enter-a1')} onMouseLeave={() => log.push('leave-a1')}>
            <Text>1</Text>
          </Box>
        </Box>
        <Box width={3} onMouseEnter={() => log.push('enter-b')}>
          <Text>b</Text>
        </Box>
      </Box>,
      { columns: 6, rows: 1 },
    );
    t.hover(0, 0);
    expect(log).toEqual(['enter-a', 'enter-a1']);
    log.length = 0;
    t.hover(0, 0);
    expect(log).toEqual([]);
    t.hover(2, 0);
    expect(log).toEqual(['leave-a1']);
    log.length = 0;
    t.hover(4, 0);
    expect(log).toEqual(['leave-a', 'enter-b']);
  });

  it('useHover drives styles', () => {
    function Hoverable(): ReactNode {
      const [hovered, hoverProps] = useHover();
      return (
        <Box {...hoverProps} width={5} bg={hovered ? 'hover' : 'card'}>
          <Text>{hovered ? 'on' : 'off'}</Text>
        </Box>
      );
    }
    const t = renderTest(<Hoverable />, { columns: 8, rows: 1 });
    expect(t.lastFrame()).toBe('off');
    t.hover(1, 0);
    expect(t.lastFrame()).toBe('on');
    expect(t.cell(0, 0)?.bg).toBe('#141414');
    t.hover(7, 0);
    expect(t.lastFrame()).toBe('off');
  });

  it('dispatches wheel events with deltas', () => {
    const deltas: number[] = [];
    function Scroller(): ReactNode {
      const [top, setTop] = useState(0);
      return (
        <Box height={2} overflow="hidden" onWheel={(e: WheelEvent) => { deltas.push(e.deltaY); setTop((v) => Math.max(0, Math.min(2, v + e.deltaY))); }} scrollTop={top}>
          <Box flexDirection="column" flexShrink={0}>
            {['r0', 'r1', 'r2', 'r3'].map((r) => (
              <Text key={r}>{r}</Text>
            ))}
          </Box>
        </Box>
      );
    }
    const t = renderTest(<Scroller />, { columns: 4, rows: 2 });
    expect(t.lastFrame()).toBe('r0\nr1');
    t.wheel(0, 0, 1);
    expect(t.lastFrame()).toBe('r1\nr2');
    t.wheel(0, 0, 5);
    expect(t.lastFrame()).toBe('r2\nr3');
    t.wheel(0, 0, -1);
    expect(t.lastFrame()).toBe('r1\nr2');
    expect(deltas.slice(0, 2)).toEqual([1, 1]);
  });
});

describe('hit testing', () => {
  it('prefers higher zIndex siblings', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box width={6} height={1}>
        <Box position="absolute" width={6} height={1} zIndex={1} onClick={() => log.push('top')} />
        <Box position="absolute" width={6} height={1} onClick={() => log.push('bottom')} />
      </Box>,
      { columns: 6, rows: 1 },
    );
    t.click(1, 0);
    expect(log).toEqual(['top']);
  });

  it('overlays capture clicks; pointerEvents none lets them through', () => {
    const log: string[] = [];
    function App({ blocking }: { blocking: boolean }): ReactNode {
      return (
        <Box width={10} height={3} onClick={() => log.push('app')}>
          <Portal>
            <Box width={4} height={1} onClick={() => log.push('toast')} />
            {blocking ? <Box position="absolute" width="100%" height="100%" onClick={() => log.push('scrim')} /> : null}
          </Portal>
        </Box>
      );
    }
    const t = renderTest(<App blocking={false} />, { columns: 10, rows: 3 });
    t.click(1, 0);
    t.click(8, 2);
    expect(log).toEqual(['toast', 'app']);
    log.length = 0;
    t.rerender(<App blocking />);
    t.click(8, 2);
    t.click(1, 0);
    expect(log).toEqual(['scrim', 'scrim']);
  });

  it('clipped parts of a box are not hit targets', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box width={3} height={1} overflow="hidden">
        <Box width={10} flexShrink={0} height={1} onClick={() => log.push('wide')} />
      </Box>,
      { columns: 10, rows: 1 },
    );
    t.click(5, 0);
    expect(log).toEqual([]);
    t.click(2, 0);
    expect(log).toEqual(['wide']);
  });
});

describe('keyboard dispatch', () => {
  it('goes to the focused chain, then useInput, then defaults', () => {
    const log: string[] = [];
    function Listener(): ReactNode {
      useInput((e) => log.push(`input:${e.key}`));
      return null;
    }
    const t = renderTest(
      <Box onKeyDown={(e) => log.push(`parent:${e.key}`)}>
        <Box focusable autoFocus onKeyDown={(e) => log.push(`child:${e.key}`)}>
          <Text>x</Text>
        </Box>
        <Listener />
      </Box>,
      { columns: 5, rows: 1 },
    );
    t.press('a');
    expect(log).toEqual(['child:a', 'parent:a', 'input:a']);
  });

  it('stopPropagation hides the key from useInput; preventDefault blocks Tab cycling', () => {
    const log: string[] = [];
    function Listener(): ReactNode {
      useInput((e) => log.push(`input:${e.key}`));
      return null;
    }
    const t = renderTest(
      <Box>
        <Box id="a" focusable autoFocus onKeyDown={(e: KeyEvent) => { if (e.key === 'x') e.stopPropagation(); if (e.key === 'tab') e.preventDefault(); }}>
          <Text>a</Text>
        </Box>
        <Box id="b" focusable>
          <Text>b</Text>
        </Box>
        <Listener />
      </Box>,
      { columns: 5, rows: 1 },
    );
    t.press('x', 'y');
    expect(log).toEqual(['input:y']);
    t.press('tab');
    expect(t.focused()?.id).toBe('a');
  });

  it('Enter and Space click the focused element (not when disabled)', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box>
        <Box id="a" focusable autoFocus onClick={(e) => log.push(`a:${e.source}`)}>
          <Text>a</Text>
        </Box>
      </Box>,
      { columns: 5, rows: 1 },
    );
    t.press('enter', 'space');
    expect(log).toEqual(['a:keyboard', 'a:keyboard']);
  });

  it('Enter/Space only click a focused element that has its own onClick', () => {
    const log: string[] = [];
    const t = renderTest(
      <Box onClick={() => log.push('card')}>
        <Box id="input" focusable autoFocus>
          <Text>input</Text>
        </Box>
      </Box>,
      { columns: 10, rows: 1 },
    );
    t.press('space', 'enter');
    expect(log).toEqual([]);
    t.click(1, 0);
    expect(log).toEqual(['card']);
  });

  it('delivers paste to onPaste on the focused chain and to useInput', () => {
    const log: string[] = [];
    function Listener(): ReactNode {
      useInput((e) => log.push(`${e.type}:${e.text}`));
      return null;
    }
    const t = renderTest(
      <Box focusable autoFocus onPaste={(e) => log.push(`onPaste:${e.text}`)}>
        <Listener />
      </Box>,
      { columns: 5, rows: 1 },
    );
    t.paste('hello\nworld');
    expect(log).toEqual(['onPaste:hello\nworld', 'paste:hello\nworld']);
  });

  it('useInput isActive toggles the listener', () => {
    const log: string[] = [];
    function Listener({ active }: { active: boolean }): ReactNode {
      useInput((e) => log.push(e.key), { isActive: active });
      return null;
    }
    const t = renderTest(<Listener active={false} />);
    t.press('a');
    t.rerender(<Listener active />);
    t.press('b');
    expect(log).toEqual(['b']);
  });

  it('Ctrl+C exits by default and can be disabled', () => {
    const t = renderTest(<Text>x</Text>);
    t.press('ctrl+c');
    expect(t.exited).toBe(true);
    const log: string[] = [];
    function Listener(): ReactNode {
      useInput((e) => log.push(`${e.ctrl ? 'ctrl+' : ''}${e.key}`));
      return null;
    }
    const u = renderTest(<Listener />, { exitOnCtrlC: false });
    u.press('ctrl+c');
    expect(u.exited).toBe(false);
    expect(log).toEqual(['ctrl+c']);
  });

  it('typing text sends one key per character', () => {
    function Input(): ReactNode {
      const [value, setValue] = useState('');
      useInput((e) => {
        if (e.key === 'backspace') setValue((v) => v.slice(0, -1));
        else if (e.text) setValue((v) => v + e.text);
      });
      return <Text>[{value}]</Text>;
    }
    const t = renderTest(<Input />, { columns: 20, rows: 1 });
    t.type('héllo 日本');
    expect(t.lastFrame()).toBe('[héllo 日本]');
    t.press('backspace');
    expect(t.lastFrame()).toBe('[héllo 日]');
  });
});

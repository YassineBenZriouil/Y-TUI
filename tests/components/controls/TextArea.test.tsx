import { describe, expect, it, vi } from 'vitest';
import { renderTest } from '../../../src/testing/index.js';
import { Box } from '../../../src/primitives/Box.js';
import { TextArea } from '../../../src/components/controls/index.js';

describe('TextArea', () => {
  it('inserts newlines, moves between lines and submits with ctrl+s', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const t = renderTest(<TextArea autoFocus onChange={onChange} onSubmit={onSubmit} />, { columns: 30, rows: 8 });
    t.type('one');
    t.press('enter');
    t.type('two');
    t.press('up', 'end');
    t.type('!');
    expect(onChange).toHaveBeenLastCalledWith('one!\ntwo');
    t.press('ctrl+s');
    expect(onSubmit).toHaveBeenCalledWith('one!\ntwo');
    expect(t.lastFrame()).toContain('one!');
    expect(t.lastFrame()).toContain('two');
  });

  it('soft-wraps long lines and scrolls to the caret', () => {
    const t = renderTest(
      <Box width={14}>
        <TextArea autoFocus rows={2} />
      </Box>,
      { columns: 20, rows: 6 },
    );
    t.type('aaaaaaaaa bbbbbbbbb ccccccccc ddddddddd');
    const frame = t.lastFrame();
    expect(frame).toContain('ddd');
    expect(frame).not.toContain('aaaaaaaaa');
    t.press('ctrl+home');
    expect(t.lastFrame()).toContain('aaaaaaaaa');
  });

  it('keeps pasted newlines', () => {
    const onChange = vi.fn();
    const t = renderTest(<TextArea autoFocus onChange={onChange} />, { columns: 30, rows: 8 });
    t.paste('a\r\nb');
    expect(onChange).toHaveBeenLastCalledWith('a\nb');
  });
});

import { describe, expect, it } from 'vitest';
import { graphemes, graphemeWidth, stringWidth, stripAnsi } from '../src/core/width.js';

describe('string width', () => {
  it('measures ASCII', () => {
    expect(stringWidth('hello')).toBe(5);
    expect(stringWidth('')).toBe(0);
  });
  it('measures CJK as wide', () => {
    expect(stringWidth('日本語')).toBe(6);
    expect(stringWidth('a日b')).toBe(4);
  });
  it('measures emoji as wide, including ZWJ sequences and flags', () => {
    expect(stringWidth('😀')).toBe(2);
    expect(stringWidth('👩‍💻')).toBe(2);
    expect(stringWidth('🇫🇷')).toBe(2);
    expect(stringWidth('❤️')).toBe(2);
  });
  it('treats combining marks as zero width', () => {
    expect(stringWidth('é')).toBe(1);
    expect(graphemes('éx')).toEqual(['é', 'x']);
  });
  it('ignores ANSI escapes and control chars', () => {
    expect(stringWidth('\u001B[31mred\u001B[0m')).toBe(3);
    expect(stripAnsi('\u001B[1;38;2;1;2;3mX\u001B[0m')).toBe('X');
    expect(graphemeWidth('\u0007')).toBe(0);
  });
  it('box drawing and block characters are narrow', () => {
    expect(stringWidth('╭─╮█▀')).toBe(5);
  });
});

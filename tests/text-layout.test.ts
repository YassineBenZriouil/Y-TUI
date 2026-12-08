import { describe, expect, it } from 'vitest';
import { wrapText } from '../src/core/text-layout.js';

describe('wrapText', () => {
  it('word-wraps', () => {
    expect(wrapText('the quick brown fox', 10)).toEqual(['the quick', 'brown fox']);
  });
  it('keeps hard newlines', () => {
    expect(wrapText('a\nb c', 10)).toEqual(['a', 'b c']);
  });
  it('breaks words longer than the line', () => {
    expect(wrapText('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });
  it('does not split wide characters', () => {
    expect(wrapText('日本語です', 5)).toEqual(['日本', '語で', 'す']);
  });
  it('drops spaces at wrap points', () => {
    expect(wrapText('aaa    bbb', 5)).toEqual(['aaa', 'bbb']);
  });
  it('truncates at the end, middle and start', () => {
    expect(wrapText('hello world', 8, 'truncate-end')).toEqual(['hello w…']);
    expect(wrapText('hello world', 8, 'truncate')).toEqual(['hello w…']);
    expect(wrapText('hello world', 8, 'truncate-middle')).toEqual(['hell…rld']);
    expect(wrapText('hello world', 8, 'truncate-start')).toEqual(['…o world']);
    expect(wrapText('hi', 8, 'truncate-end')).toEqual(['hi']);
    expect(wrapText('hello', 1, 'truncate-end')).toEqual(['…']);
  });
  it('expands tabs', () => {
    expect(wrapText('a\tb', 20)).toEqual(['a    b']);
  });
});

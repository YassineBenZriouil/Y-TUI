import { describe, expect, it } from 'vitest';
import { detectColorDepth, gradientAt, pack, parseColor, rgbTo16, rgbTo256, sgrColor } from '../src/core/color.js';

describe('parseColor', () => {
  it('parses hex forms', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#ff3b30')).toEqual({ r: 255, g: 59, b: 48, a: 1 });
    expect(parseColor('#00000080')?.a).toBeCloseTo(128 / 255);
  });
  it('parses rgb() and rgba()', () => {
    expect(parseColor('rgb(1, 2, 3)')).toEqual({ r: 1, g: 2, b: 3, a: 1 });
    expect(parseColor('rgba(0, 0, 0, 0.6)')).toEqual({ r: 0, g: 0, b: 0, a: 0.6 });
    expect(parseColor('rgb(100%, 0%, 50%)')).toEqual({ r: 255, g: 0, b: 128, a: 1 });
  });
  it('parses named colours case-insensitively', () => {
    expect(parseColor('Red')).toBeDefined();
    expect(parseColor('brightBlue')).toBeDefined();
    expect(parseColor('transparent')?.a).toBe(0);
  });
  it('rejects garbage', () => {
    expect(parseColor('#ggg')).toBeUndefined();
    expect(parseColor('notacolor')).toBeUndefined();
    expect(parseColor('#12345')).toBeUndefined();
  });
});

describe('palette fallback', () => {
  it('maps greys onto the 256 grey ramp', () => {
    expect(rgbTo256(0x11, 0x11, 0x11)).toBe(233);
    expect(rgbTo256(0x8a, 0x8a, 0x8a)).toBe(245);
  });
  it('maps pure colours onto the cube', () => {
    expect(rgbTo256(255, 0, 0)).toBe(196);
    expect(rgbTo256(0, 0, 0)).toBe(16);
    expect(rgbTo256(255, 255, 255)).toBe(231);
  });
  it('maps to ANSI 16', () => {
    expect(rgbTo16(0, 0, 0)).toBe(0);
    expect(rgbTo16(255, 255, 255)).toBe(15);
    expect(rgbTo16(255, 59, 48)).toBe(9);
  });
  it('emits SGR per depth', () => {
    const red = pack({ r: 255, g: 59, b: 48, a: 1 });
    expect(sgrColor(red, 'truecolor', false)).toBe('38;2;255;59;48');
    expect(sgrColor(red, 'truecolor', true)).toBe('48;2;255;59;48');
    expect(sgrColor(red, '256', false)).toMatch(/^38;5;\d+$/);
    expect(sgrColor(red, '16', false)).toBe('91');
    expect(sgrColor(red, '16', true)).toBe('101');
    expect(sgrColor(red, 'none', false)).toBe('39');
    expect(sgrColor(-1, 'truecolor', true)).toBe('49');
  });
});

describe('detectColorDepth', () => {
  it('honours FORCE_COLOR and NO_COLOR', () => {
    expect(detectColorDepth({ FORCE_COLOR: '0', COLORTERM: 'truecolor' })).toBe('none');
    expect(detectColorDepth({ FORCE_COLOR: '3' }, false)).toBe('truecolor');
    expect(detectColorDepth({ NO_COLOR: '1', COLORTERM: 'truecolor' })).toBe('none');
  });
  it('detects truecolor terminals', () => {
    expect(detectColorDepth({ COLORTERM: 'truecolor' })).toBe('truecolor');
    expect(detectColorDepth({ TERM_PROGRAM: 'iTerm.app', TERM: 'xterm-256color' })).toBe('truecolor');
    expect(detectColorDepth({ TERM: 'xterm-kitty' })).toBe('truecolor');
  });
  it('falls back to 256 and 16', () => {
    expect(detectColorDepth({ TERM: 'xterm-256color' })).toBe('256');
    expect(detectColorDepth({ TERM: 'xterm' })).toBe('16');
    expect(detectColorDepth({ TERM: 'dumb' })).toBe('none');
    expect(detectColorDepth({ COLORTERM: 'truecolor' }, false)).toBe('none');
  });
});

describe('gradients', () => {
  it('interpolates multi-stop gradients', () => {
    const c = (v: string) => parseColor(v) ?? { r: 0, g: 0, b: 0, a: 0 };
    const stops = [c('#000'), c('#fff'), c('#000')];
    expect(gradientAt(stops, 0).r).toBe(0);
    expect(gradientAt(stops, 0.5).r).toBe(255);
    expect(gradientAt(stops, 0.25).r).toBeCloseTo(127.5);
    expect(gradientAt(stops, 1).r).toBe(0);
  });
});

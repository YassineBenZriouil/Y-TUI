import { eastAsianWidth } from 'get-east-asian-width';

let segmenter: Intl.Segmenter | undefined;

function getSegmenter(): Intl.Segmenter {
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  return segmenter;
}

// eslint-disable-next-line no-control-regex -- matching ANSI escapes is the point
const ANSI_RE = /\u001B(?:\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001B]*(?:\u0007|\u001B\\)|[@-Z\\-_])/g;
let emojiRe: RegExp | undefined;

function isEmoji(g: string): boolean {
  // The `v` flag needs ES2024 syntax support in TypeScript; Node 20 has it at runtime.
  emojiRe ??= new RegExp('^\\p{RGI_Emoji}$', 'v');
  return emojiRe.test(g);
}
const ZERO_WIDTH_RE = /^(?:\p{Mn}|\p{Me}|\p{Cf}|[\u200B-\u200F]|[\uFE00-\uFE0F])+$/u;
const PRINTABLE_ASCII_RE = /^[ -~]*$/;

/** Remove ANSI escape sequences from a string. */
export function stripAnsi(text: string): string {
  return text.includes('\u001B') ? text.replace(ANSI_RE, '') : text;
}

/** Split a string into grapheme clusters (user-perceived characters). */
export function graphemes(text: string): string[] {
  if (PRINTABLE_ASCII_RE.test(text)) return text.split('');
  const out: string[] = [];
  for (const s of getSegmenter().segment(text)) out.push(s.segment);
  return out;
}

/** Terminal column width of a single grapheme cluster: 0, 1 or 2. */
export function graphemeWidth(g: string): 0 | 1 | 2 {
  const cp = g.codePointAt(0);
  if (cp === undefined) return 0;
  if (g.length === 1 && cp >= 0x20 && cp < 0x7f) return 1;
  if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if (ZERO_WIDTH_RE.test(g)) return 0;
  if (g.length > 1 && (g.includes('\uFE0F') || isEmoji(g))) return 2;
  return eastAsianWidth(cp) === 2 ? 2 : 1;
}

/** Terminal column width of a string (ANSI escapes ignored). */
export function stringWidth(text: string): number {
  const clean = stripAnsi(text);
  if (PRINTABLE_ASCII_RE.test(clean)) return clean.length;
  let w = 0;
  for (const g of graphemes(clean)) w += graphemeWidth(g);
  return w;
}

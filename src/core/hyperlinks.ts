/**
 * OSC 8 terminal hyperlinks: escape sequences, URL sanitising and
 * conservative support detection.
 */

const ESC = '\u001B';
const ST = `${ESC}\\`;

/** Close the current hyperlink. */
export const OSC8_CLOSE = `${ESC}]8;;${ST}`;

/**
 * Make a URL safe to embed in an OSC 8 sequence: only printable ASCII
 * remains. Control characters (including ESC and BEL) are dropped, spaces
 * and non-ASCII characters are percent-encoded.
 */
export function sanitizeUrl(url: string): string {
  let out = '';
  for (const ch of url) {
    const c = ch.codePointAt(0) ?? 0;
    if (c >= 0x21 && c <= 0x7e) out += ch;
    else if (c < 0x20 || (c >= 0x7f && c <= 0x9f)) continue;
    else out += encodeURIComponent(ch);
  }
  return out;
}

/** Short stable id so terminals group the cells of one link (e.g. across wrapped lines). */
function linkId(url: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < url.length; i++) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Open a hyperlink to `url` (sanitised). Returns '' for an empty URL. */
export function osc8Open(url: string): string {
  const safe = sanitizeUrl(url);
  if (safe.length === 0) return '';
  return `${ESC}]8;id=${linkId(safe)};${safe}${ST}`;
}

export interface HyperlinkEnv {
  FORCE_HYPERLINK?: string | undefined;
  NO_COLOR?: string | undefined;
  TERM?: string | undefined;
  TERM_PROGRAM?: string | undefined;
  TERM_PROGRAM_VERSION?: string | undefined;
  VTE_VERSION?: string | undefined;
  WT_SESSION?: string | undefined;
  TMUX?: string | undefined;
  STY?: string | undefined;
  CI?: string | undefined;
  TEAMCITY_VERSION?: string | undefined;
}

function version(v: string | undefined): [number, number] {
  const s = v ?? '';
  if (/^\d{3,4}$/.test(s)) {
    // VTE_VERSION style: 6003 => 0.60.3
    return [0, Number.parseInt(s.slice(0, s.length - 2), 10)];
  }
  const [a, b] = s.split('.').map((n) => Number.parseInt(n, 10));
  return [a ?? Number.NaN, b ?? Number.NaN];
}

/**
 * Whether the terminal is known to support OSC 8 hyperlinks. Conservative:
 * an allow-list of terminals (after the `supports-hyperlinks` package:
 * iTerm2 3.1+, WezTerm, VS Code 1.72+, Ghostty, kitty, Alacritty, VTE 0.50.1+
 * terminals such as GNOME Terminal, Windows Terminal), and false for
 * non-TTYs, `TERM=dumb`, `NO_COLOR`, CI and multiplexers (tmux, screen).
 * `FORCE_HYPERLINK=1` / `=0` overrides.
 */
export function detectHyperlinks(env: HyperlinkEnv, isTTY = true): boolean {
  const force = env.FORCE_HYPERLINK;
  if (force !== undefined && force !== '') return !(force === '0' || force === 'false');
  if (!isTTY) return false;
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return false;
  const term = (env.TERM ?? '').toLowerCase();
  if (term === 'dumb') return false;
  if (env.TMUX !== undefined || env.STY !== undefined || term.startsWith('screen') || term.startsWith('tmux')) return false;
  if (env.CI !== undefined || env.TEAMCITY_VERSION !== undefined) return false;
  if (env.WT_SESSION !== undefined) return true;
  const [major, minor] = version(env.TERM_PROGRAM_VERSION);
  switch (env.TERM_PROGRAM) {
    case 'iTerm.app':
      return major > 3 || (major === 3 && minor >= 1);
    case 'WezTerm':
      return major >= 20200620;
    case 'vscode':
      return major > 1 || (major === 1 && minor >= 72);
    case 'ghostty':
      return true;
    default:
      break;
  }
  if (env.VTE_VERSION !== undefined && env.VTE_VERSION !== '') {
    if (env.VTE_VERSION === '0.50.0') return false;
    const [vMajor, vMinor] = version(env.VTE_VERSION);
    return vMajor > 0 || vMinor >= 50;
  }
  return term === 'xterm-kitty' || term === 'xterm-ghostty' || term === 'alacritty';
}

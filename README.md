<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/hero-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/hero-light.png">
  <img alt="The Y-TUI component gallery running in a terminal: big block type, cards, a live counter and a sidebar" src="docs/screenshots/hero-dark.png">
</picture>

# Y-TUI

**[Website](https://y-tui.benzriouil.com)**

```text
Y-TUI SYSTEM v0.1.0
MEMORY CHECK 65536K OK
> LOADING MODULES…
  CORE ........................ OK
  COMPONENTS .................. OK
READY.
█
```

**React for the terminal.** Build full-screen terminal apps with cards, big type, inputs, charts and overlays, and use them with the mouse and keyboard the way you would a web page. It has the manners of an 80s workstation: it boots, it types, its cursor blinks, and a small CRT called Bit keeps you company. It all stays black and white, and every animation holds still with one flag.

- **Flexbox layout** powered by Yoga: `<Box>` takes `flexDirection`, `gap`, `padding`, percentages, `position="absolute"`, scrolling and `zIndex`.
- **Mouse and keyboard.** Click, hover, drag and wheel events, `onKeyDown`, and a `useInput` hook. Events bubble like they do in the DOM.
- **Focus.** Tab order, `autoFocus`, `tabIndex`, focus traps for dialogs, and `focusin` / `focusout`.
- **Portals** for modals, toasts, dropdowns and tooltips that sit above the whole app.
- **Truecolor** with automatic fallback to 256 or 16 colours. Translucent colours blend, and text can use gradients.
- **YBZ themes.** Black-and-white dark and light themes are built in. `createTheme` makes your own, and every colour a component paints can be overridden with a prop.
- **45+ components** in eight groups: layout, typography, controls, overlays, data, feedback, retro and the mascot.
- **Retro personality.** A boot sequence, a typewriter, block cursors and a marquee, plus retro defaults: a block spinner, a blinking block caret and a CRT power-on for modals.
- **Motion on one clock.** `useAnimation`, `useInterval` and `useTimeout` run on the app clock, and reduced motion turns every animation into its end state.
- **Headless testing** with `renderTest`: press keys, click cells, move virtual time, read frames, and export SVG screenshots.

## `> INSTALL`

Not on npm yet. Install it straight from the repository (it builds itself on install):

```bash
npm install git+https://github.com/YassineBenZriouil/Y-TUI.git react
```

Once it is published to npm:

```bash
npm install @ybz/y-tui react
```

- Node.js 20 or later.
- ESM only (`"type": "module"` or `.mjs`).
- React 19 is a peer dependency.
- TypeScript types are included. Use `"jsx": "react-jsx"` in `tsconfig.json`.

Or follow the steps on the **[website](https://y-tui.benzriouil.com)**.

## `> RUN`

```tsx
// app.tsx
import { useState } from 'react';
import { Box, Button, Card, Heading, Paragraph, render, useApp, useInput } from '@ybz/y-tui';

function App() {
  const { exit } = useApp();
  const [count, setCount] = useState(0);
  useInput((e) => {
    if (e.key === 'q') exit();
  });
  return (
    <Box flexDirection="column" padding={2} gap={1}>
      <Heading size="2xl">Hello</Heading>
      <Card title="Counter" subtitle="Click, or Tab to a button and press Enter" width={48}>
        <Paragraph>Clicked {count} times.</Paragraph>
        <Box gap={2}>
          <Button variant="primary" autoFocus onClick={() => setCount((c) => c + 1)}>
            Count
          </Button>
          <Button variant="ghost" onClick={() => setCount(0)}>
            Reset
          </Button>
        </Box>
      </Card>
      <Paragraph color="textMuted">Press q to quit.</Paragraph>
    </Box>
  );
}

await render(<App />).waitUntilExit();
```

Run it with `npx tsx app.tsx` from a package with `"type": "module"` (the top-level `await` needs ESM), or compile it with `tsc` first. `render` takes over the terminal: it switches to the alternate screen and turns on raw mode and mouse reporting. The terminal is restored on `exit()`, Ctrl+C, a crash or a signal.

## `> GALLERY`

Every component is live in the gallery example (`npm run example -- gallery` in a clone of this repo). It boots first. Press any key to skip.

<table>
  <tr>
    <td width="50%"><img alt="The gallery boot log: a memory check, module lines ending in OK, and READY. with a block cursor" src="docs/screenshots/boot.png"><br><sub><b>Boot.</b> <code>BootSequence</code> on launch. Any key skips it.</sub></td>
    <td width="50%"><img alt="The Retro section: a typewriter console, cursor shapes, a marquee, Bit and a BootSequence code sample" src="docs/screenshots/retro.png"><br><sub><b>Retro.</b> Typewriter, cursors, marquee, boot sequence and Bit.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img alt="Typography: BigText in block, slim and shade fonts, headings and body copy" src="docs/screenshots/typography.png"><br><sub><b>Typography.</b> BigText, headings, body copy, code, keys and links.</sub></td>
    <td width="50%"><img alt="Cards: default, outlined and elevated cards, and selectable plan cards" src="docs/screenshots/cards.png"><br><sub><b>Cards.</b> Default, outlined, elevated and interactive cards.</sub></td>
  </tr>
  <tr>
    <td><img alt="Controls: buttons, text fields with an error state, a select and a password field" src="docs/screenshots/controls.png"><br><sub><b>Controls.</b> Buttons, fields, select, checkbox, switch, radios and tabs.</sub></td>
    <td><img alt="The controls section in the YBZ light theme" src="docs/screenshots/controls-light.png"><br><sub><b>Light theme.</b> The same controls in <code>ybzLight</code>.</sub></td>
  </tr>
  <tr>
    <td><img alt="A modal dialog with a text field and a select over a dimmed app" src="docs/screenshots/modal.png"><br><sub><b>Modal.</b> Focus trap, scrim, Esc to close.</sub></td>
    <td><img alt="Two toasts stacked at the bottom of the screen, one with an Undo action" src="docs/screenshots/toasts.png"><br><sub><b>Toasts and tooltips.</b> Rendered in portals above the app.</sub></td>
  </tr>
  <tr>
    <td><img alt="Data dashboard: stats with big numbers and sparklines, a braille line chart and a bar chart" src="docs/screenshots/data.png"><br><sub><b>Data.</b> Stats, sparklines, line and bar charts, table and list.</sub></td>
    <td><img alt="The data dashboard in a custom indigo and amber theme made with createTheme" src="docs/screenshots/theme-dusk.png"><br><sub><b>Custom colours.</b> A theme made with <code>createTheme</code>.</sub></td>
  </tr>
  <tr>
    <td><img alt="Feedback: progress bars, spinners, badges, tags and skeletons" src="docs/screenshots/feedback.png"><br><sub><b>Feedback.</b> Progress, spinners, badges, tags, alerts and skeletons.</sub></td>
    <td><img alt="Layout: a responsive grid, a fractional column template, a scroll view and dividers" src="docs/screenshots/layout.png"><br><sub><b>Layout.</b> Stacks, responsive grid, dividers and scroll views.</sub></td>
  </tr>
</table>

## `> COMPONENTS`

All components are exported from `@ybz/y-tui`. See [docs/COMPONENTS.md](docs/COMPONENTS.md) for every prop.

| Group | Components |
|---|---|
| [Primitives](docs/COMPONENTS.md#primitives) | `Box`, `Text`, `Newline`, `Spacer`, `Portal` |
| [Layout](docs/COMPONENTS.md#layout) | `Stack`, `HStack`, `VStack`, `Center`, `Container`, `Grid`, `Divider`, `ScrollView` |
| [Typography](docs/COMPONENTS.md#typography) | `BigText`, `Heading`, `Paragraph`, `Caption`, `Label`, `Code`, `Kbd`, `Link` |
| [Controls](docs/COMPONENTS.md#controls) | `Button`, `Card`, `TextInput`, `TextArea`, `Checkbox`, `RadioGroup`, `Switch`, `SegmentedControl`, `Tabs`, `Select` |
| [Overlays](docs/COMPONENTS.md#overlays) | `Modal` / `Dialog`, `ToastProvider` + `useToast`, `Tooltip` |
| [Data](docs/COMPONENTS.md#data) | `Stat`, `Sparkline`, `LineChart`, `BarChart`, `Table`, `List`, `KeyValue` / `DescriptionList` |
| [Feedback](docs/COMPONENTS.md#feedback) | `ProgressBar`, `Spinner`, `Badge`, `Tag`, `Alert` / `Callout`, `Skeleton`, `EmptyState` |
| [Retro](docs/COMPONENTS.md#retro) | `BootSequence`, `Typewriter`, `Cursor`, `Marquee` |
| [Mascot](docs/COMPONENTS.md#mascot) | `Mascot` / `Bit` |

Props follow web conventions: `variant`, `size`, `disabled`, `autoFocus`, `onClick`, `onChange`, and `value` / `defaultValue` (or `checked` / `defaultChecked`) for controlled and uncontrolled use.

```tsx
<TextInput label="Email" placeholder="e.g. ada@example.com" value={email} onChange={setEmail} error={invalid ? 'Enter a full address.' : undefined} />
<Select label="Region" options={['Europe', 'Americas', 'Asia']} defaultValue="Europe" searchable />
<Switch label="Sync on save" defaultChecked />
<Table columns={[{ key: 'name', header: 'Name', sortable: true }, { key: 'size', header: 'Size' }]} data={files} height={10} />
```

## `> MEET BIT`

<img alt="Bit, a small block-glyph CRT, in the gallery header with an ERR 13: ACCESS DENIED speech bubble next to an error toast" src="docs/screenshots/bit.png">

Bit is the Y-TUI mascot: a tiny CRT workstation drawn in block glyphs. It blinks when idle, scans its eyes while thinking, runs a bar across its screen while loading, and says things in a terse system voice. Click it and it startles, then winks.

```tsx
import { Bit, Mascot } from '@ybz/y-tui';

<Mascot mood="thinking" say="> LOADING MODULES…" />
<Bit size="sm" mood="happy" />
<Mascot mood="sad" say="ERR 404: NOTHING HERE YET" animated={false} />
```

- Moods: `idle`, `thinking`, `loading`, `happy`, `sad`, `sleeping`, `surprised`, `wink`.
- Sizes: `sm` (4 rows), `md` (6 rows, the default), `lg` (9 rows).
- `say` opens a speech bubble that types itself out. `typing={false}` shows it at once.
- Black and white by default. `color`, `screen`, `faceColor`, `detailColor` and the bubble colours are props.
- `EmptyState` can show it too: `<EmptyState mascot="sleeping" />`.

## `> RETRO`

Four components for the workstation feel. They all run on the app clock and all honour reduced motion.

```tsx
import { BootSequence, Cursor, Marquee, Text, Typewriter } from '@ybz/y-tui';

// A power-on log, then your app. Any key or a click skips it.
<BootSequence lines={['NETWORK', { label: 'CACHE', status: 'WARM' }]}>
  <App />
</BootSequence>

// Text typed out one character at a time.
<Typewriter text="ALL SYSTEMS NOMINAL. 0 ERRORS." speed={35} onDone={next} />

// A blinking block cursor at the end of a prompt.
<Text>
  {'> '}
  <Cursor shape="block" />
</Text>

// A one-line ticker that scrolls when the text does not fit.
<Marquee text="OK · ALL MODULES LOADED · READY." width={24} />
```

The rest of the library speaks the same way. The first four are on by default, the rest are opt-in:

| Component | Retro touch | On or off |
|---|---|---|
| `Spinner` | `blocks`, a quadrant scan (`▖▘▝▗`). Also `classic` (`\|/-\`), `scanner` (`[=   ]`) and `ellipsis`. | `variant="dots"` or any other variant |
| `TextInput`, `TextArea` | A blinking block caret, solid while you type. | `blinkCaret={false}` |
| `Modal` | A CRT power-on: it opens as a thin strip and unrolls in about 180 ms. | `powerOn={false}` |
| `EmptyState` | Title `NO DATA.` when none is given. Add Bit with `mascot`. | Pass a `title` |
| `Alert`, `ToastProvider` | `voice="system"` swaps the icon for `INFO`, `OK`, `WARN` or `ERR`. | Off by default (`voice="icon"`) |
| `ToastProvider` | `typed` types each message out like a terminal reply. | Off by default |
| `ProgressBar` | `appearance="ascii"` draws `[#####.....]`, `appearance="blocks"` draws `█████░░░░░`. | Off by default (`smooth`) |

## `> MOTION`

Everything that moves runs on one app clock owned by the renderer. The same hooks are yours to use:

```tsx
import { useState } from 'react';
import { Text, useAnimation, useInterval, useReducedMotion } from '@ybz/y-tui';

function Meter() {
  const { progress } = useAnimation({ duration: 400, easing: 'easeOut' });
  return <Text>{'█'.repeat(Math.round(progress * 20))}</Text>;
}

function Uptime() {
  const [seconds, setSeconds] = useState(0);
  useInterval(() => {
    setSeconds((s) => s + 1);
  }, 1000);
  return <Text>UP {seconds}s</Text>;
}

function Blinker() {
  const reduced = useReducedMotion();
  const [on, setOn] = useState(true);
  // useInterval is a timer, not an animation: check reduced motion yourself when it drives motion.
  useInterval(() => {
    setOn((v) => !v);
  }, reduced ? null : 530);
  return <Text>{on ? '█' : ' '}</Text>;
}
```

- `useAnimation({ duration, delay?, easing?, loop?, active?, fps?, onDone? })` returns `{ progress, linear, elapsed, done, restart }`. Progress comes from elapsed time, so dropped frames never slow it down.
- `useInterval(callback, ms)` and `useTimeout(callback, ms)` run on the app clock. Pass `null` to pause or cancel.
- `easings` holds `linear`, `easeIn`, `easeOut`, `easeInOut` and `steps(n)`.

**Reduced motion.** Turn it on with `render(<App />, { reducedMotion: true })`, or from the environment with `YTUI_REDUCED_MOTION=1` or any non-empty `NO_MOTION`. `YTUI_REDUCED_MOTION=0` forces it off. Then every animation shows its end state from the first frame: typewriters print the whole text, cursors and the caret hold steady, spinners and Bit stand still, modals open at once, and a `BootSequence` is skipped. Timers that are not motion, such as toast auto-dismiss and tooltip delays, keep running. `detectReducedMotion(process.env)` exposes the same check.

## `> THEME`

The default theme is `ybzDark`. `ybzLight` is also built in. Pass a theme to `render`, or wrap any subtree in a `ThemeProvider`. Providers can be nested.

```tsx
import { createTheme, render, ThemeProvider, ybzDark } from '@ybz/y-tui';

const dusk = createTheme(ybzDark, {
  name: 'dusk',
  colors: { bg: '#0d1024', card: '#161a38', text: '#eef0ff', primary: '#ffb86b', focusRing: '#7ee0d2' },
});

render(<App />, { theme: dusk });
// or theme part of the UI: <ThemeProvider theme={dusk}>…</ThemeProvider>
```

<img alt="The theme section: the active theme's colour tokens as swatches and a createTheme code sample" src="docs/screenshots/theme.png">

**Phosphor themes.** For a real monochrome monitor, two opt-in themes paint everything in one hue: `phosphorAmber` (P3 amber) and `phosphorGreen` (P1 green). `createPhosphorTheme(name, '#rrggbb')` makes one in any colour. Errors keep the YBZ red. The defaults never use them.

```tsx
import { createPhosphorTheme, phosphorAmber, render } from '@ybz/y-tui';

render(<App />, { theme: phosphorAmber });

const ice = createPhosphorTheme('phosphor-ice', '#9fe7ff');
```

<img alt="The Retro section of the gallery in the amber phosphor theme: every text, border and surface in shades of amber on black" src="docs/screenshots/phosphor-amber.png">

Any colour prop accepts:

- a theme token (`'card'`, `'textMuted'`, …),
- a literal (`'#ff6fa8'`, `'#ffffff80'`, `'rgb(…)'`, `'rgba(…)'`),
- a named colour (`'cyan'`, `'brightBlue'`, `'transparent'`).

Every component also has props for the colours it paints. Override them for one instance:

```tsx
<Button variant="primary" bg="#7ee0d2" color="black">Deploy</Button>
<Card title="Usage" bg="rgba(255,255,255,0.04)" borderColor="#353d74" titleColor="#ffb86b">…</Card>
<BigText gradient={['#ffb86b', '#ff6fa8', '#9d8cff']}>Y-TUI</BigText>
```

Theme tokens: `bg`, `recessed`, `surface`, `card`, `elevated`, `border`, `borderSubtle`, `borderInput`, `hover`, `active`, `text`, `textSecondary`, `textTertiary`, `textMuted`, `textGhost`, `textDisabled`, `placeholder`, `primary`, `primaryText`, `danger`, `dangerText`, `focusRing`, `scrim`, `selection`, `selectionText`, `iconActive`, `iconInactive`. Their dark and light values are listed in [docs/CORE-CONTRACT.md](docs/CORE-CONTRACT.md#theme). In the defaults, red (`danger`) is used only for errors.

Output is downsampled to the terminal's colour depth. Depth is detected from `COLORTERM`, `TERM`, `TERM_PROGRAM`, `FORCE_COLOR` and `NO_COLOR`; you can force it with `render(el, { colorDepth: '256' })`.

## `> INPUT`

```tsx
import { Box, Text, useFocus, useInput } from '@ybz/y-tui';

function Row({ label, onOpen }: { label: string; onOpen: () => void }) {
  const { isFocused, focusProps } = useFocus();
  return (
    <Box
      {...focusProps}
      onClick={onOpen} // mouse click, or Enter / Space while focused
      onKeyDown={(e) => {
        if (e.key === 'delete') e.stopPropagation();
      }}
      bg={isFocused ? 'selection' : undefined}
      paddingX={1}
    >
      <Text>{label}</Text>
    </Box>
  );
}

function Shortcuts({ openPalette }: { openPalette: () => void }) {
  // App-wide shortcuts, whatever is focused.
  useInput((e) => {
    if (e.ctrl && e.key === 'k') openPalette();
  });
  return null;
}
```

- Key events go to the focused element's `onKeyDown` first and bubble up. Then `useInput` handlers run, newest first. Last come the default actions: Tab and Shift+Tab move focus, and Enter or Space clicks.
- Mouse handlers: `onClick`, `onMouseDown`, `onMouseUp`, `onMouseMove`, `onMouseEnter`, `onMouseLeave`, `onWheel`. The `useHover()` hook covers the common hover case.
- Focus: `focusable`, `tabIndex`, `autoFocus` and `disabled` on any `Box`, plus `useFocusManager()` for `focusNext()` and `focus(id)`. `onFocus`, `onBlur`, `onFocusIn` and `onFocusOut` work as in the DOM.
- `trapFocus` on a `Box` keeps Tab inside it. While a trap is open, `useInput` handlers behind it are muted, which is what `Modal` relies on. Pass `{ global: true }` to keep a handler active anyway.
- `useTerminalSize()` re-renders on resize, and `measureElement(ref.current)` returns a box's last layout.

**Hyperlinks.** `<Text href="https://yassine.benzriouil.com">` and `<Link href>` write OSC 8 links. The terminal opens them on Cmd+click or Ctrl+click. Links are only written where the terminal supports them (iTerm2, WezTerm, VS Code, Ghostty, kitty, Alacritty, Windows Terminal and others). `FORCE_HYPERLINK=1` or `0` overrides the check.

**Console capture.** While the app runs, `console.log`, `info`, `debug`, `warn` and `error` are captured, so they don't break the screen. The output is printed after the terminal is restored. Turn this off with `render(el, { patchConsole: false })`.

## `> TEST`

`@ybz/y-tui/testing` renders into memory with no terminal. Every interaction goes through the real input parser and returns once the frame is painted. Time is virtual: it only moves when you call `t.advance(ms)`, so animations are deterministic.

```tsx
import { expect, test } from 'vitest';
import { Button } from '@ybz/y-tui';
import { renderTest } from '@ybz/y-tui/testing';

test('counts clicks', () => {
  let clicks = 0;
  const t = renderTest(<Button onClick={() => { clicks += 1; }}>Save</Button>, { columns: 40, rows: 5 });
  const { x, y } = t.find('Save')!;
  t.click(x, y);
  t.press('tab', 'enter');
  expect(clicks).toBe(2);
  expect(t.lastFrame()).toContain('Save');
  t.unmount();
});
```

`renderTest` returns an instance with these methods:

| Methods | What they do |
|---|---|
| `lastFrame()`, `cell(x, y)`, `find(text)` | Read the frame as text, inspect one cell's characters and colours, locate text. |
| `press(...keys)`, `type(text)`, `paste(text)` | Send keyboard input. |
| `click(x, y)`, `hover(x, y)`, `wheel(x, y, dy)` | Send mouse input. |
| `advance(ms)`, `now()` | Move the virtual clock forward, firing timers and animations in order. Read the virtual time. |
| `resize(cols, rows)`, `focused()`, `await flush(ms?)` | Resize the terminal, get the focused element, wait for real async work (it also advances the clock by `ms`). |
| `toSVG({ title })` | Returns a screenshot as an SVG string with a themed window frame. Every image in this README was made this way. |

Pass `{ reducedMotion: true }` to `renderTest` to test the still state. It defaults to `false`, whatever the environment says.

```tsx
import { expect, test } from 'vitest';
import { Typewriter } from '@ybz/y-tui';
import { renderTest } from '@ybz/y-tui/testing';

test('types out on the virtual clock', () => {
  const t = renderTest(<Typewriter text="READY." speed={50} />, { columns: 20, rows: 1 });
  expect(t.lastFrame()).not.toContain('READY.');
  t.advance(300);
  expect(t.lastFrame()).toContain('READY.');
  t.unmount();
});
```

## `> EXAMPLES`

Clone the repo, run `npm install`, then:

```bash
npm run example -- gallery      # every component, live (boots first; 1-9 and 0 sections, t theme, q quit)
npm run example -- hello        # a card, a counter and a modal
npm run example -- typography   # big block type and text styles
npm run example -- layout       # stacks, grid, dividers, scroll view
npm run example -- controls     # buttons, fields and choice controls on tabs
npm run example -- overlays     # modal, toasts, tooltips
npm run example -- data         # stats, charts, sortable table, virtual list
npm run example -- feedback     # progress, spinners, badges, alerts, skeletons
npm run example -- retro        # typewriter console, cursors, marquee, boot sequence
npm run example -- mascot       # Bit in every mood and size

# Render to an SVG instead of the terminal:
npm run example -- gallery --svg out.svg --columns 120 --rows 40 [--light] [--reduced-motion] [--press 7,t] [--advance 500]

# Let the boot finish, open the Retro section, let its text type out:
npm run example -- gallery --svg retro.svg --columns 120 --rows 40 --advance 2000 --press 0 --advance 4300

# Run in the terminal without animation:
npm run example -- gallery --reduced-motion
```

- `--press` and `--advance` run in the order given and can repeat. `--advance <ms>` moves the virtual clock, the same as `t.advance(ms)`. Both only apply with `--svg`.
- `--reduced-motion` renders with reduced motion, in the terminal too. Without it, `render` reads `YTUI_REDUCED_MOTION` and `NO_MOTION`.
- In the gallery, `t` cycles Dark, Light, Dusk (a `createTheme` theme), Amber and Green.

## `> DEVELOP`

```bash
npm run build         # compile src to dist
npm run typecheck     # tsc --noEmit over src, tests, examples and scripts
npm run lint          # eslint, type-aware, zero warnings
npm test              # vitest
npm run screenshots   # regenerate docs/screenshots from the gallery (headless)
```

`npm run screenshots` renders the gallery with `renderTest`. It turns each SVG into a 2x PNG with Playwright's `chrome-headless-shell`, so no window is ever opened. If the shell is missing, install it once with `npx playwright install chromium-headless-shell`.

The frozen core API is documented in [docs/CORE-CONTRACT.md](docs/CORE-CONTRACT.md).

## `> CREDITS`

Made by [yassine.benzriouil.com](https://yassine.benzriouil.com).

## `> LICENSE`

ISC

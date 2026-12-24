# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Y-TUI (`@ybz/y-tui`, repo `YassineBenZriouil/Y-TUI`) is a React renderer for full-screen terminal apps. It has its own `react-reconciler` host, `yoga-layout` flexbox, a cell buffer with diffed truecolor output, mouse and keyboard input, focus management, a renderer-owned motion clock, YBZ themes, a component library with a retro-computer personality and a mascot (Bit), and a headless test renderer on virtual time with SVG export. Some identifiers keep the old unhyphenated name on purpose: the `YTUI_REDUCED_MOTION` env variable and the internal host types `ytui-box`, `ytui-text` and `ytui-span`. Do not rename them. It is ESM only and needs Node 20 or later. React 19 is a peer dependency. The package is **not published**, because ownership of the `ybz` npm scope has not been verified. Do not run `npm publish`.

The public core API is frozen in `docs/CORE-CONTRACT.md`. Read it before you change the core or write a component. Components build only on that contract and never reach into `src/core/*` internals. If a component needs something the contract lacks, extend the core deliberately and update the contract document.

## Commands

```bash
npm install
npm run build        # rm -rf dist && tsc -p tsconfig.build.json (src only -> dist)
npm run typecheck    # tsc --noEmit over src, tests, examples, scripts
npm run lint         # eslint strictTypeChecked + stylisticTypeChecked, --max-warnings 0
npm test             # vitest run (tests/**/*.test.{ts,tsx})
npx vitest run tests/focus.test.tsx              # single file
npx vitest run tests/focus.test.tsx -t "trap"    # single test by name
npm run example -- <name>                        # run examples/<name>.tsx in the current terminal
npm run example -- <name> --svg out.svg [--columns 80] [--rows 24] [--light] [--reduced-motion] [--press tab,enter] [--advance 500]
npm run screenshots  # regenerate docs/screenshots (scripts/screenshots.ts) [--only hero-dark,retro] [--keep-svg]
```

- Examples default-export a component. `--svg` renders headlessly through `renderTest`. `--light` swaps in `ybzLight`. `--reduced-motion` renders with reduced motion (in a real terminal too). `--press` (comma-separated key names, sent through `t.press`) and `--advance <ms>` (moves the virtual clock through `t.advance`) are steps: they run in the order given and may repeat, so `--advance 2000 --press 2 --advance 2200` lets the gallery boot, opens section 2 and lets its text type out. Steps only apply with `--svg`.
- `scripts/screenshots.ts` renders the gallery at 120x40 with `renderTest`, runs each shot's `steps` (key arrays or virtual-ms numbers), exports SVG and rasterizes it to a 2x PNG with Playwright's chrome-headless-shell. Each shot starts with `BOOT` (2000 ms, lets the boot finish) and ends with `SETTLE` (2200 ms, lets typed text finish with 530 ms cursors in their on phase) or `SETTLE_RETRO` (4300 ms). Keep the time since the last key under 30 s or Bit falls asleep. Never press Enter on the footer credit link: in a real terminal it runs `open`.
- Lint is type-aware and covers every file, including tests, examples and scripts. Prefix unused variables with `_`.

## Architecture

**Pipeline** (`src/core/renderer.tsx` coordinates it):
1. `reconciler.ts` is the React host config. It builds `ElementNode`s (`dom.ts`) of type `ytui-box`, `ytui-text` and `ytui-span`. Every box and text node owns a yoga node. Spans do not, because they are inline style runs inside a text node. Text nodes measure themselves through a yoga measure function (`text-layout.ts`, `width.ts` for grapheme and wide-character widths). `styles.ts` maps layout props onto yoga, including min-size emulation: columns do not shrink below their content unless the box has `overflow="hidden"` or an explicit `flexShrink`.
2. A commit marks the renderer dirty. In `render()` mode, frames are throttled to `fps`. `paint.ts` runs layout, then paints the main root and then the overlay root into a `CellBuffer` (`buffer.ts`). Painting respects `zIndex` among siblings, clipping, scroll offsets and translucent blending. It also records the hit list used for mouse targeting.
3. `output.ts` `diffFrames` compares the new buffer with the previous one and writes only the changed cells, inside synchronized-output markers, downsampled to the detected colour depth (`color.ts`). A resize clears the previous buffer so the next frame is a full redraw.

**Theme resolution** happens in React, not in the host. `Box` and `Text` call `useTheme()` and `resolveColor()` and pass resolved RGBA values to the host nodes. Theme changes therefore re-render normally. Resolution tries a token first, then a colour literal, then a named colour, and throws a `TypeError` for anything else. Tokens are mapped from YBZ `tokens/themes/*.json` in `src/theme/theme.ts`. `src/theme/phosphor.ts` builds the opt-in `phosphorAmber` / `phosphorGreen` themes (`createPhosphorTheme`) as brightness tiers of one hue over `ybzDark`.

**Motion** (`src/core/clock.ts`, `src/hooks/motion.ts`). Time belongs to the renderer. It owns a `Clock`: `render()` uses a real clock (`performance.now` and global timers), `renderTest` a `VirtualClock` that starts at 0 and only moves on `t.advance(ms)`. Every pending timer is cancelled when the app unmounts. Components reach the clock only through `useInterval`, `useTimeout` and `useAnimation` (progress from elapsed clock time, sampled at `fps`, default 30, always landing on the start and end of a run). `useReducedMotion()` reports the `reducedMotion` option; `render()` auto-detects it with `detectReducedMotion` (`YTUI_REDUCED_MOTION`, then `NO_MOTION`), `renderTest` defaults it to false. Under reduced motion `useAnimation` is at its end state from the first render; `useInterval`/`useTimeout` still fire, so a component whose interval drives motion must pass `null` itself.

**Input and events.** `input.ts` `InputParser` turns raw bytes into key, mouse (SGR), paste and other events. A lone ESC is held back and flushed after 40 ms. `Renderer.dispatch` handles events in this frozen order:
1. Ctrl+C exits.
2. `onKeyDown` runs on the focused element and then bubbles up the host tree.
3. `useInput` handlers run newest first.
4. Default actions run: Tab and Shift+Tab move focus, and Enter or Space fires `onClick` only if the focused element has its own `onClick`.

Scoping works by registration order. `focus.ts` hands out one monotonic `stamp()` shared by traps and input listeners. While a `trapFocus` box is active, listeners stamped before the innermost trap are skipped unless they pass `{ global: true }`. Mouse targeting uses the topmost painted hit entry. Clicks fire on the common ancestor of the press and release targets. Bubbling follows the host tree, so content inside a portal bubbles to the overlay root and not to the React parent of the `<Portal>`.

**Portals.** The renderer owns two roots, `root` (the app) and `overlay`. `<Portal>` uses `createPortal` into `overlay`, wrapped in a full-screen absolute box with `pointerEvents="none"`. React context, including the theme, still flows through. The overlay root paints after the app root, and it comes after the app in Tab order.

**Lifecycle** (`src/render.ts`). `render()` enters the alternate screen, turns on raw mode, hides the cursor, disables autowrap, and enables bracketed paste and SGR mouse. A single idempotent `restore()` undoes all of it. It runs on `unmount()`, `useApp().exit()`, Ctrl+C, render errors (reported to stderr after the restore, and `waitUntilExit` rejects), `uncaughtException` / `unhandledRejection` (exit code 1), SIGINT, SIGTERM and SIGHUP (exit code 128+n), and process `exit`. `patchConsole` captures `console.*` while the app runs and replays the output after the restore. Patches stack and unlink cleanly when several instances overlap. Direct `process.stdout.write` is not captured.

**Headless testing** (`src/testing`, exported as `@ybz/y-tui/testing`). `renderTest` drives the same `Renderer` with manual scheduling and a virtual clock. `t.advance(ms)` fires due app-clock timers in order (each inside `act`) and paints; `t.now()` reads virtual time; `await t.flush(ms)` waits real time for raw timers and async effects and advances the virtual clock by the same amount. Every interaction (`press`, `type`, `click`, `resize` and so on) is encoded to raw bytes (`keys.ts`) and passed through the real `InputParser`. React work is flushed with `act`, so the call returns with a painted frame. `act` only exists in development builds; under `NODE_ENV=production`, use `await t.flush()`. `toSVG` (`core/svg.ts`) turns the buffer into an SVG with a themed window frame, and it draws box-drawing and block glyphs as vectors. `renderTest` never patches the console.

**Components** live in `src/components/<group>/` (`layout`, `typography`, `controls`, `data`, `feedback`, `overlays`, `retro`, `mascot`). `retro` holds `Typewriter`, `Cursor`, `Marquee` and `BootSequence`; `mascot` holds `Mascot` / `Bit` (art in `art.ts`, all motion derived from tick counts in `useTicker.ts`). Each group has an `index.ts` barrel, and `src/index.ts` re-exports every component and its props type. Shared helpers (`internal.ts`, `editing.ts`, `big-text-layout.ts`, `useTicker.ts` and similar) are never exported from a barrel.

**Gallery** (`examples/gallery.tsx`, `examples/gallery/`: `shell.tsx`, `personality.tsx`, `themes.ts`, `context.ts`, `parts.tsx`, `sections/`). It boots first with a `BootSequence` (about 1.7 s; any key skips it, reduced motion skips it, `replayBoot` plays it again). Then a sidebar lists 10 sections, keys 1-9 and 0: Overview, Typography, Layout, Cards, Controls, Overlays, Data, Feedback, Theme, Retro. Tab moves into a section, Esc returns to the sidebar, `t` cycles Dark / Light / Dusk (a `createTheme` custom theme) / Amber / Green (phosphor), `q` quits. Bit sits in the header and reacts to events; section titles and his lines type out on the app clock.

## Rules

- **Git:** everything goes directly on `main`, with one commit per task. Never create branches or worktrees.
- **TypeScript:** strict, with `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `verbatimModuleSyntax`.
  - Declare optional props as `prop?: T | undefined`.
  - Use `import type` for type-only imports.
  - Spread conditionally (`...(x ? { theme: x } : {})`) rather than passing `undefined` where the target type forbids it.
- **Imports:** NodeNext ESM, so relative imports must use the `.js` suffix, including imports of `.tsx` files (`'../../primitives/Box.js'`).
- **Component layout:** add new components as `src/components/<group>/<Name>.tsx` and export them from the group `index.ts` and from `src/index.ts`. Put tests in `tests/components/<group>/<Name>.test.tsx` using `renderTest`. Add or extend an example under `examples/`.
- **Motion:** components never use raw `setTimeout`, `setInterval` or `Date.now`. Use `useInterval`, `useTimeout` or `useAnimation` so time runs on the app clock.
  - Honour `useReducedMotion()`: show the final state with no blinking, typing, scrolling or boot log, and pass `null` to an interval that drives motion. Motion that delays content must be skippable by the user.
  - Dismissal and delay timers (a toast's auto-dismiss, a tooltip's delay) are not motion. They keep running under reduced motion.
- **Tests on virtual time:** anything timed is tested with `t.advance(ms)` (and `renderTest(..., { reducedMotion: true })` for the still state). Never wait on real time (`setTimeout`, sleeps, polling) for them; `await t.flush()` is only for raw timers and async effects outside the app clock.
- **Colours and design:** defaults use YBZ theme tokens and never hard-coded hex.
  - The palette is black and white. `danger` is for errors only. There are no accent colours, gradients or shadows by default. Colour appears only when the user overrides it or opts into a coloured theme (phosphor Amber/Green, or the gallery's Dusk).
- **Personality:** Y-TUI speaks like a retro computer. Copy is a terse system voice in caps (`READY.`, `ERR 404: NOTHING HERE YET`, `ANY KEY TO SKIP`), with block cursors, typed text and a boot log. Bit, the monitor-headed mascot, carries the voice; keep him black and white by default with every colour overridable. Retro defaults must still respect reduced motion.
  - Every colour a component paints must be overridable by a prop.
  - Rounded borders combined with `bg` need `backgroundClip="padding-box"`.
- **Side effects:** importing the package must have no side effects (`"sideEffects": false`). Terminal setup happens only inside `render()`.
- **Verification:** never open a terminal or a window to verify anything, and do not run `npm run example -- <name>` without `--svg` yourself.
  - Use `renderTest` assertions or `toSVG`.
  - For an image, rasterize the SVG headlessly with Playwright's chromium headless shell (installed under `~/Library/Caches/ms-playwright`). Never use a headed browser.
- **No GitHub links:** do not add repo or GitHub links in any UI, example or gallery. Credit links go to https://yassine.benzriouil.com only.

## Known limitations

- **No inline rendering mode.** Output always uses absolute cursor positioning over a full-screen buffer. `altScreen: false` only skips the alternate screen, so the app still paints over the normal screen. Ink-style inline output below the prompt is not supported.
- **Grid** (`components/layout/Grid.tsx`) is rows of flex boxes. It supports column tracks (`n`, `'1fr'`, `'auto'`) and `minItemWidth`, but it has no row or column spans and no explicit placement.
- **List and Table** are virtualised with one fixed `itemHeight` shared by every row. Rows of variable height are not supported.
- **Input scoping depends on registration order, not tree position.** A background `useInput` handler that mounts or re-activates (`isActive`) while a trap is open counts as being inside the trap.
- **`zIndex`** orders siblings only. To stack above the whole app, use `<Portal>`.
- **Dropdowns and tooltips** are positioned from `measureElement` or `onLayout`, which return the previous frame's layout. The first frame can be off by one layout pass.
- **Hyperlinks:** the terminal handles OSC 8 link clicks itself, and the app receives no event. Output is gated by a conservative allow-list (`detectHyperlinks`).
- **Unsupported content:** the reconciler throws for `<Box>` inside `<Text>` and for bare strings outside `<Text>`.

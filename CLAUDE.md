# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Y-TUI (`@ybz/y-tui`) is a React renderer for full-screen terminal apps. It has its own `react-reconciler` host, `yoga-layout` flexbox, a cell buffer with diffed truecolor output, mouse and keyboard input, focus management, YBZ themes, a component library, and a headless test renderer with SVG export. It is ESM only and needs Node 20 or later. React 19 is a peer dependency. The package is **not published**, because ownership of the `ybz` npm scope has not been verified. Do not run `npm publish`.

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
npm run example -- <name> --svg out.svg [--columns 80] [--rows 24] [--light] [--press tab,enter]
npm run screenshots  # regenerate docs/screenshots (scripts/screenshots.ts)
```

- Examples default-export a component. `--svg` renders headlessly through `renderTest`. `--light` swaps in `ybzLight`. `--press` sends comma-separated key names through `t.press` before the snapshot is taken.
- Lint is type-aware and covers every file, including tests, examples and scripts. Prefix unused variables with `_`.

## Architecture

**Pipeline** (`src/core/renderer.tsx` coordinates it):
1. `reconciler.ts` is the React host config. It builds `ElementNode`s (`dom.ts`) of type `ytui-box`, `ytui-text` and `ytui-span`. Every box and text node owns a yoga node. Spans do not, because they are inline style runs inside a text node. Text nodes measure themselves through a yoga measure function (`text-layout.ts`, `width.ts` for grapheme and wide-character widths). `styles.ts` maps layout props onto yoga, including min-size emulation: columns do not shrink below their content unless the box has `overflow="hidden"` or an explicit `flexShrink`.
2. A commit marks the renderer dirty. In `render()` mode, frames are throttled to `fps`. `paint.ts` runs layout, then paints the main root and then the overlay root into a `CellBuffer` (`buffer.ts`). Painting respects `zIndex` among siblings, clipping, scroll offsets and translucent blending. It also records the hit list used for mouse targeting.
3. `output.ts` `diffFrames` compares the new buffer with the previous one and writes only the changed cells, inside synchronized-output markers, downsampled to the detected colour depth (`color.ts`). A resize clears the previous buffer so the next frame is a full redraw.

**Theme resolution** happens in React, not in the host. `Box` and `Text` call `useTheme()` and `resolveColor()` and pass resolved RGBA values to the host nodes. Theme changes therefore re-render normally. Resolution tries a token first, then a colour literal, then a named colour, and throws a `TypeError` for anything else. Tokens are mapped from YBZ `tokens/themes/*.json` in `src/theme/theme.ts`.

**Input and events.** `input.ts` `InputParser` turns raw bytes into key, mouse (SGR), paste and other events. A lone ESC is held back and flushed after 40 ms. `Renderer.dispatch` handles events in this frozen order:
1. Ctrl+C exits.
2. `onKeyDown` runs on the focused element and then bubbles up the host tree.
3. `useInput` handlers run newest first.
4. Default actions run: Tab and Shift+Tab move focus, and Enter or Space fires `onClick` only if the focused element has its own `onClick`.

Scoping works by registration order. `focus.ts` hands out one monotonic `stamp()` shared by traps and input listeners. While a `trapFocus` box is active, listeners stamped before the innermost trap are skipped unless they pass `{ global: true }`. Mouse targeting uses the topmost painted hit entry. Clicks fire on the common ancestor of the press and release targets. Bubbling follows the host tree, so content inside a portal bubbles to the overlay root and not to the React parent of the `<Portal>`.

**Portals.** The renderer owns two roots, `root` (the app) and `overlay`. `<Portal>` uses `createPortal` into `overlay`, wrapped in a full-screen absolute box with `pointerEvents="none"`. React context, including the theme, still flows through. The overlay root paints after the app root, and it comes after the app in Tab order.

**Lifecycle** (`src/render.ts`). `render()` enters the alternate screen, turns on raw mode, hides the cursor, disables autowrap, and enables bracketed paste and SGR mouse. A single idempotent `restore()` undoes all of it. It runs on `unmount()`, `useApp().exit()`, Ctrl+C, render errors (reported to stderr after the restore, and `waitUntilExit` rejects), `uncaughtException` / `unhandledRejection` (exit code 1), SIGINT, SIGTERM and SIGHUP (exit code 128+n), and process `exit`. `patchConsole` captures `console.*` while the app runs and replays the output after the restore. Patches stack and unlink cleanly when several instances overlap. Direct `process.stdout.write` is not captured.

**Headless testing** (`src/testing`, exported as `@ybz/y-tui/testing`). `renderTest` drives the same `Renderer` with manual scheduling. Every interaction (`press`, `type`, `click`, `resize` and so on) is encoded to raw bytes (`keys.ts`) and passed through the real `InputParser`. React work is flushed with `act`, so the call returns with a painted frame. `act` only exists in development builds; under `NODE_ENV=production`, use `await t.flush()`. `toSVG` (`core/svg.ts`) turns the buffer into an SVG with a themed window frame, and it draws box-drawing and block glyphs as vectors. `renderTest` never patches the console.

**Components** live in `src/components/<group>/` (`layout`, `typography`, `controls`, `data`, `feedback`, `overlays`). Each group has an `index.ts` barrel, and `src/index.ts` re-exports every component and its props type. Shared helpers (`internal.ts`, `editing.ts`, `big-text-layout.ts` and similar) are never exported from a barrel. `examples/gallery.tsx` and `examples/gallery/` hold a full showcase of every component.

## Rules

- **Git:** everything goes directly on `main`, with one commit per task. Never create branches or worktrees.
- **TypeScript:** strict, with `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `verbatimModuleSyntax`.
  - Declare optional props as `prop?: T | undefined`.
  - Use `import type` for type-only imports.
  - Spread conditionally (`...(x ? { theme: x } : {})`) rather than passing `undefined` where the target type forbids it.
- **Imports:** NodeNext ESM, so relative imports must use the `.js` suffix, including imports of `.tsx` files (`'../../primitives/Box.js'`).
- **Component layout:** add new components as `src/components/<group>/<Name>.tsx` and export them from the group `index.ts` and from `src/index.ts`. Put tests in `tests/components/<group>/<Name>.test.tsx` using `renderTest`. Add or extend an example under `examples/`.
- **Colours and design:** defaults use YBZ theme tokens and never hard-coded hex.
  - The palette is black and white. `danger` is for errors only. There are no accent colours, gradients or shadows by default. Colour appears only when the user overrides it.
  - Every colour a component paints must be overridable by a prop.
  - Rounded borders combined with `bg` need `backgroundClip="padding-box"`.
- **Side effects:** importing the package must have no side effects (`"sideEffects": false`). Terminal setup happens only inside `render()`.
- **Verification:** never open a terminal or a window to verify anything, and do not run `npm run example -- <name>` without `--svg` yourself.
  - Use `renderTest` assertions or `toSVG`.
  - For an image, rasterize the SVG headlessly with Playwright's chromium headless shell (installed under `~/Library/Caches/ms-playwright`). Never use a headed browser.
- **No GitHub links:** do not add repo or GitHub links in any UI, example or gallery. Credit links go to https://ybz.vercel.app only.

## Known limitations

- **No inline rendering mode.** Output always uses absolute cursor positioning over a full-screen buffer. `altScreen: false` only skips the alternate screen, so the app still paints over the normal screen. Ink-style inline output below the prompt is not supported.
- **Grid** (`components/layout/Grid.tsx`) is rows of flex boxes. It supports column tracks (`n`, `'1fr'`, `'auto'`) and `minItemWidth`, but it has no row or column spans and no explicit placement.
- **List and Table** are virtualised with one fixed `itemHeight` shared by every row. Rows of variable height are not supported.
- **Input scoping depends on registration order, not tree position.** A background `useInput` handler that mounts or re-activates (`isActive`) while a trap is open counts as being inside the trap.
- **`zIndex`** orders siblings only. To stack above the whole app, use `<Portal>`.
- **Dropdowns and tooltips** are positioned from `measureElement` or `onLayout`, which return the previous frame's layout. The first frame can be off by one layout pass.
- **Hyperlinks:** the terminal handles OSC 8 link clicks itself, and the app receives no event. Output is gated by a conservative allow-list (`detectHyperlinks`).
- **Unsupported content:** the reconciler throws for `<Box>` inside `<Text>` and for bare strings outside `<Text>`.

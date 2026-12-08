# Y-TUI core contract

The frozen public API of the core (v0.1). Component authors build on this and nothing else. If something you need is missing, extend the core deliberately; never reach into `src/core/*` internals from a component.

## Conventions

- Components live in `src/components/<group>/<Name>.tsx` (groups: `layout`, `typography`, `controls`, `overlays`, `data`, `feedback`, `retro`, `mascot`). Every component and its props type is exported from `src/index.ts`.
- Import core APIs from relative paths inside `src/` (for example `../../primitives/Box.js`). Use the `.js` suffix (NodeNext ESM).
- Colours: use theme tokens (`'card'`, `'textMuted'`, …), never hard-coded hex in defaults. Every colour a component paints must be overridable by a prop. Defaults follow the YBZ Design System: black and white, `danger` (#ff3b30) for errors only, no accent colours, gradients or shadows.
- Tests go in `tests/components/<group>/<Name>.test.tsx` and use `renderTest` from `src/testing/index.js`. Never open a terminal window.
- Strict TS (`exactOptionalPropertyTypes`): declare optional props as `prop?: T | undefined`.

## Rendering

```ts
render(element, options?) => Instance  // { rerender(el), unmount(), waitUntilExit(): Promise<void> }
```

Options: `stdout`, `stdin`, `stderr`, `theme` (default `ybzDark`), `exitOnCtrlC` (true), `colorDepth` (`'truecolor' | '256' | '16' | 'none'`, auto-detected from `FORCE_COLOR`, `NO_COLOR`, `COLORTERM`, `TERM_PROGRAM`, `TERM`), `mouse` (true), `altScreen` (true), `fillBackground` (true), `fps` (60), `handleProcessEvents` (true), `process`, `hyperlinks` (OSC 8 output; auto-detected, see `<Text href>`), `patchConsole` (true), `reducedMotion` (auto-detected: `YTUI_REDUCED_MOTION=1`/`true`/`yes` on, `0`/`false`/`no` off, otherwise a non-empty `NO_MOTION` turns it on; see Motion).

- Full-screen: alternate screen, raw mode, hidden cursor, SGR mouse (click, drag, any-motion hover, wheel), bracketed paste, autowrap off.
- The terminal is restored on `unmount()`, `useApp().exit()`, Ctrl+C, render errors (printed to stderr, `waitUntilExit` rejects), `uncaughtException` / `unhandledRejection` (printed, exit code 1), `SIGINT` / `SIGTERM` / `SIGHUP` (exit 128+n) and process `exit`. Importing the package has no side effects.
- Console: with `patchConsole` (default), `console.log/info/debug/warn/error` are captured while the app runs (formatted with `util.format`) and printed once the terminal is restored, on every exit path (log/info/debug to `stdout`, warn/error to `stderr`; on a crash before the error report). The originals are put back on exit; overlapping instances unlink cleanly. Direct `process.stdout.write` is not captured. `renderTest` never patches.
- Frames are diffed: only changed cells are written, inside synchronized-output markers, at most `fps` per second. Resizing redraws fully.
- The app is wrapped in a root `Box` (`flexDirection="column"`, full screen, `bg="bg"`, `color="text"`).

## `<Box>`

Flexbox container. **Default `flexDirection` is `row`** (CSS); the root is a column.

| Group | Props |
|---|---|
| Layout | `display` (`flex`/`none`), `position` (`relative`/`absolute`), `top right bottom left`, `width height minWidth minHeight maxWidth maxHeight` (cells or `'50%'`; width/height also `'auto'`), `aspectRatio`, `flex`, `flexDirection`, `flexWrap`, `flexGrow`, `flexShrink`, `flexBasis`, `justifyContent`, `alignItems`, `alignSelf`, `alignContent`, `gap rowGap columnGap`, `padding paddingX paddingY paddingTop…`, `margin marginX marginY marginTop…` (number or `'auto'`), `overflow` (`visible`/`hidden`) |
| Paint | `bg` (alias `backgroundColor`), `backgroundClip` (`border-box` default, `padding-box`), `color` (inherited text colour, like CSS), `borderStyle` (`single rounded double heavy dashed ascii none`), `borderColor`, `borderTopColor borderRightColor borderBottomColor borderLeftColor`, `borderTop borderRight borderBottom borderLeft` (`false` hides a side), `zIndex`, `scrollTop`, `scrollLeft` |
| Focus | `focusable`, `tabIndex` (>0 first, 0 tree order, -1 click/code only; implies focusable), `autoFocus`, `trapFocus`, `disabled`, `id` |
| Events | `onClick onMouseDown onMouseUp onMouseMove onMouseEnter onMouseLeave onWheel onKeyDown onPaste onFocus onBlur onFocusIn onFocusOut onLayout`, `pointerEvents` (`auto`/`none`) |
| Other | `ref` (a `YElement`: `id`, `getRect()`, `focus()`, `blur()`, `contains(other)`) |

Rules:

- Each visible border side takes one cell of layout. Border colour defaults to the inherited `color` (CSS `currentColor`).
- `bg` fills the border box by default. With rounded borders use `backgroundClip="padding-box"` so the corners stay on the parent background.
- Translucent colours (`rgba()`, `#rrggbbaa`, the `scrim` token) blend over what is already painted, foreground included.
- **Min-size emulation:** in a column, children do not shrink below their content by default (they overflow, as CSS `min-height: auto` does). A box with `overflow="hidden"` or an explicit `flexShrink` does shrink. In a row, children shrink and text wraps.
- Scrolling: `overflow="hidden"` plus `scrollTop` / `scrollLeft`. Children are offset; hit-testing follows what is painted.
- `zIndex` orders siblings only. Use `<Portal>` to stack above the whole app.
- Strings must be inside `<Text>`; a `<Box>` cannot be inside a `<Text>`.

## `<Text>`

Props: `color`, `bg` (alias `backgroundColor`; covers the glyphs only), `bold italic underline dim strikethrough inverse`, `wrap` (`wrap` default, `truncate` = `truncate-end`, `truncate-middle`, `truncate-start`), `align` (`left center right`), `gradient` (two or more colours, horizontal across the text box), `href` (OSC 8 hyperlink). A nested `<Text>` is an inline span that inherits and overrides styles (`wrap`, `align` and `gradient` apply to the outer one). `\n` and `<Newline count>` break lines; tabs become 4 spaces; ANSI escapes are stripped. Wide characters (CJK, emoji) take two cells.

**Hyperlinks:** `href` makes the glyphs an OSC 8 terminal hyperlink (nested spans inherit it, wrapped lines keep it). The terminal opens it on Cmd+click / Ctrl+click (with mouse reporting on, some terminals need Shift held); the app gets no event for that. `href` does not add an underline itself (style it as you like); `toSVG` draws linked cells underlined and never exports the link. Output: links are emitted only when the `hyperlinks` render option is on; it defaults to `detectHyperlinks(env, isTTY)`, an allow-list (iTerm2 3.1+, WezTerm, VS Code 1.72+, Ghostty, kitty, Alacritty, VTE 0.50.1+, Windows Terminal) that is false for non-TTYs, `TERM=dumb`, `NO_COLOR`, CI, tmux and screen; `FORCE_HYPERLINK=1`/`0` overrides. Each run of linked cells is opened and closed separately; URLs are reduced to printable ASCII (controls dropped, the rest percent-encoded). `Link` (typography) takes `href` too: without `onClick`, clicking it or pressing Enter does nothing in the app.

`<Spacer />` is a `Box` with `flexGrow={1}`.

## `<Portal zIndex?>`

Renders children into the overlay layer above the app, inside a full-screen, mouse-transparent (`pointerEvents="none"`) column box. Higher `zIndex` portals sit on top. Theme and all React context flow through. Use it for modals (scrim `Box` with `bg="scrim"`, `width/height="100%"`), toasts, dropdowns (position with `measureElement(ref.current)` or `onLayout`) and tooltips.

## Events

Classes: `YEvent` (`type`, `target`, `currentTarget`, `stopPropagation()`, `preventDefault()`, `propagationStopped`, `defaultPrevented`), `KeyEvent` (`key`, `text`, `ctrl`, `meta`, `shift`, `sequence`, `printable`), `MouseEvent` (`x`, `y`, `localX`, `localY`, `button` `left|middle|right|none`, `ctrl`, `meta`, `shift`, `source` `mouse|keyboard`), `WheelEvent` (`deltaX`, `deltaY`: down = +1), `FocusEvent` (`type` `focus|blur|focusin|focusout`, `relatedTarget`).

Key names: printable characters are the character itself (`'a'`, `'A'` with `shift`, `'é'`). Named keys: `up down left right home end pageup pagedown insert delete backspace enter escape tab space f1…f12`. Ctrl+letter is `{ key: 'c', ctrl: true }`. `text` is the inserted text (`''` for non-printables and ctrl/meta combos).

**Dispatch order (frozen):**

1. Ctrl+C exits first when `exitOnCtrlC` is on.
2. `keydown` goes to the focused element's `onKeyDown`, then bubbles up its ancestors.
3. Unless propagation was stopped, `useInput` handlers run **newest first** (the most recently mounted or activated). Any of them can stop propagation. **Trap scoping:** while a `trapFocus` box is active, handlers registered (mounted or re-activated via `isActive`) *before* the innermost trap was activated are skipped, unless they pass `{ global: true }`. So the app behind an open `Modal` hears nothing, while the modal's own handler (registered together with its trap, even when called in the component that renders the trap) still runs. Caveat: a background handler that mounts or re-activates while the trap is open counts as inside it. Paste is scoped the same way.
4. Unless `preventDefault()` was called: Tab / Shift+Tab move focus, and Enter / Space fire `onClick` (`source: 'keyboard'`, bubbling) on the focused element, only if that element has its own `onClick` (web activation behaviour).

- Paste (bracketed) goes to `onPaste` on the focused chain, then to `useInput` with `event.type === 'paste'`, `key === 'paste'` and `text` set to the whole paste.
- Mouse: the target is the topmost painted box under the pointer (paint order respects `zIndex`, portals, clipping and `pointerEvents`). `mousedown`, `mouseup`, `mousemove`, `wheel` and `click` bubble. A click fires on the nearest common ancestor of the press and release targets, and is skipped on `disabled` boxes. `mouseenter` and `mouseleave` do not bubble; they fire for each box entering or leaving the hovered chain. A left `mousedown` focuses the nearest focusable ancestor; clicking non-focusable space keeps the current focus. `preventDefault()` on `mousedown` skips that.
- Focus events: on every focus change, in DOM order, `blur` (old element), `focusout` (bubbles from the old element), `focus` (new element), `focusin` (bubbles from the new element). `onFocus`/`onBlur` do not bubble; `onFocusIn`/`onFocusOut` do (with `stopPropagation()` and `currentTarget`), so a container can track focus-within: `onFocusOut={(e) => { if (!ref.current?.contains(e.relatedTarget)) close(); }}`. When the focused element unmounts, focus becomes `null` and `focusout` (target: the removed element, `relatedTarget: null`) bubbles from its former parent; `onBlur` does not fire.
- Bubbling follows the **host tree**. Content in a `<Portal>` bubbles up to the portal layer, not to the React parent of the `<Portal>`.

## Focus

Tab order: positive `tabIndex` ascending, then tree order (main tree, then overlays); hidden (`display="none"`) and `disabled` boxes are skipped. While a `trapFocus` box is mounted, focus (Tab, click and programmatic) is confined to it, and the first focusable inside is focused if focus was outside. Nested traps stack. When a trap unmounts, focus returns to the element that had it before. If the focused element unmounts, focus becomes `null`.

## Hooks

| Hook | Returns |
|---|---|
| `useApp()` | `{ exit(error?) }` |
| `useInput(handler, { isActive?, global? })` | — (handler receives a `KeyEvent`; see dispatch step 3 for trap scoping and `global`) |
| `useFocus({ autoFocus?, disabled?, tabIndex?, id? })` | `{ isFocused, focusProps, ref, focus(), blur() }`. Spread `focusProps` (`ref`, `focusable`, …) on a `Box`. |
| `useFocusManager()` | `{ focused, focusNext(), focusPrevious(), focus(id or element), blur() }` |
| `useHover()` | `[hovered, { onMouseEnter, onMouseLeave }]` |
| `useTerminalSize()` | `{ columns, rows }` (re-renders on resize) |
| `useTheme()` | the nearest `Theme` |
| `measureElement(el)` | `{ x, y, width, height }` from the last frame (not a hook) |
| `useReducedMotion()` | `boolean`: the app was rendered with reduced motion |
| `useInterval(cb, ms \| null)` | — (calls the latest `cb` every `ms` on the app clock; `null` pauses) |
| `useTimeout(cb, ms \| null)` | — (calls the latest `cb` once, `ms` after mount or after `ms` changes; `null` cancels) |
| `useAnimation({ duration, delay?, easing?, loop?, active?, fps?, onDone? })` | `{ progress, linear, elapsed, done, restart() }` (see Motion) |

## Motion

Time belongs to the renderer. Every timer and animation in a component goes through the app clock (`useInterval`, `useTimeout`, `useAnimation`), never raw `setTimeout` / `setInterval` / `Date.now`, so it is deterministic under `renderTest` and its timers are cancelled when the app unmounts. `render()` uses real time (`performance.now`); `renderTest` uses a virtual clock that starts at 0 and **never moves on its own** (see `t.advance(ms)`).

- `useInterval` / `useTimeout` are plain timers and ignore reduced motion (a toast's auto-dismiss or a tooltip's delay still fires: dismissal and delay timers are not motion). When an interval drives motion (a blink, a spinner frame), check `useReducedMotion()` and pass `null`. Intervals are at least 1 ms and do not drift on the virtual clock. A `useTimeout` only restarts when `ms` changes; to restart it on other changes, remount it under a new `key`.
- `useAnimation` derives progress from elapsed clock time, sampled `fps` times a second (default 30) and always landing exactly on the start (after `delay`) and the end of a run. `progress` is eased (`easing`: `'linear'` default, `'easeIn'`, `'easeOut'`, `'easeInOut'`, or a function; `easings` also has `steps(n)`), `linear` is not, `elapsed` is ms into the run. `loop` repeats forever (`done` stays false). `active={false}` holds it at 0, and turning it on again (or `restart()`, or changing `duration`/`delay`/`loop`) starts over. `onDone` fires once per finished run.
- **Reduced motion** (`reducedMotion` render / `renderTest` option): `useAnimation` is at its end state from the first render (`progress` 1, `done` true, also for loops, which hold still; `onDone` fires once). Components must then show their final state: no blinking, no typing, no scrolling, no boot log. Motion must also always be skippable by the user where it delays content (see `BootSequence`).

## Theme

`ThemeProvider` (nestable), `useTheme`, `createTheme(overrides)` / `createTheme(base, overrides)` (deep partial merge), `ybzDark` (default), `ybzLight`, `resolveColor(value, theme)`.

Phosphor themes (opt-in, never a default): `phosphorAmber`, `phosphorGreen`, and `createPhosphorTheme(name, '#rrggbb', danger?)`, which turns every text, surface, border, primary and focus token of `ybzDark` into a brightness tier of one hue (`danger` stays YBZ red unless given).

`Theme = { name, mode: 'dark' | 'light', colors: ThemeColors, borderStyle, focusBorderStyle }`. Colour tokens (`ThemeColorToken`), mapped from YBZ `tokens/themes/*.json`:

| Token | Dark | Light | Use |
|---|---|---|---|
| `bg` / `recessed` | #000000 | #f5f5f7 | page ground / wells and inputs inside cards |
| `surface` | #0a0a0a | #ffffff | chrome: bars, sidebars, menus, toasts, tooltips |
| `card` | #111111 | #fafafa | cards, panels |
| `elevated` | #111111 | #fafafa | dialogs (YBZ `component.dialog.bg`) |
| `border` / `borderSubtle` / `borderInput` | #1a1a1a / #1e1e1e / #2a2a2a | #d5d5d5 / #e5e5e5 / #c7c7c7 | structural / hairline / control edges (use `borderInput` for visible strokes) |
| `hover` / `active` | #141414 / #1a1a1a | #f0f0f2 / #e8e8ed | hover wash / selected or pressed fill |
| `text` `textSecondary` `textTertiary` `textMuted` `textGhost` `textDisabled` `placeholder` | #fff #c7c7c7 #999 #8a8a8a #6e6e6e #4a4a4a #4a4a4a | #1d1d1f #555 #888 #6e6e73 #8e8e93 #aeaeb2 #aeaeb2 | text levels |
| `primary` / `primaryText` | #ffffff / #000000 | #1d1d1f / #ffffff | primary button fill / label |
| `danger` / `dangerText` | #ff3b30 / #ff3b30 | #ff3b30 / #1d1d1f | error stroke / error copy (errors only) |
| `focusRing` | #ffffff | #1d1d1f | focus indication |
| `scrim` | rgba(0,0,0,0.6) | rgba(0,0,0,0.25) | modal backdrop |
| `selection` / `selectionText` | #4a4a4a / #ffffff | #c7c7c7 / #1d1d1f | selected rows and text |
| `iconActive` / `iconInactive` | #ffffff / #6e6e6e | #1d1d1f / #8e8e93 | icons |

`ColorValue` resolution order: theme token, then colour literal (`#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`), then named colour (`black red green yellow blue magenta cyan white gray`, `bright*`, `orange purple pink`, `transparent`). Unknown values throw a `TypeError`. Output falls back from truecolor to 256 or 16 colours automatically.

## Utilities

`stringWidth`, `graphemes`, `stripAnsi`, `wrapText(text, width, mode)`, `BORDERS` (glyph sets per `BorderStyle`), `parseColor`, `mix`, `gradientAt`, `detectColorDepth`, `detectHyperlinks`. `easings`, `detectReducedMotion(env)`. Types: `Easing`, `EasingName`, `UseAnimationOptions`, `Animation`, `FocusEventType`, `HyperlinkEnv`, `BoxProps`, `TextProps`, `LayoutProps`, `Dimension`, `BorderStyle`, `TextWrap`, `ColorValue`, `Theme`, `ThemeColors`, `YElement`, `LayoutRect`, `KeyInfo`, `MouseButton`, `RGBA`, `ColorDepth`.

## Testing: `@ybz/y-tui/testing`

```ts
const t = renderTest(<App />, { columns: 80, rows: 24, theme?, fillBackground?, exitOnCtrlC?, reducedMotion? });
```

`reducedMotion` defaults to false whatever the environment says. Time is virtual: app-clock timers only fire on `advance(ms)` (or `flush(ms)`), so animated frames are exact and repeatable (`t.advance(530)` toggles a `Cursor`). Animations sample at their `fps`, so a frame shows the last sample, not the exact `advance` time.

Every interaction is synchronous: it is dispatched through the real input parser, React work is flushed (via React's `act`, development builds only; under `NODE_ENV=production` use `await t.flush()`), and a frame is painted before the call returns.

| Method | |
|---|---|
| `lastFrame()` | plain text, trailing spaces trimmed per line |
| `cell(x, y)` | `{ char, width, fg, bg, bold, dim, italic, underline, inverse, strikethrough, href }` (colours `#rrggbb` or `null`; `href` the OSC 8 link or `null`) |
| `buffer()` | the raw `CellBuffer` |
| `find(text)` | `{ x, y }` of the first match |
| `press(...keys)` | `'a'`, `'enter'`, `'tab'`, `'shift+tab'`, `'ctrl+c'`, `'meta+x'`, `'ctrl+right'`, `'pagedown'`, `'f5'`, `'escape'`, `'space'`, … |
| `type(text)`, `paste(text)`, `write(raw)` | text input, bracketed paste, raw bytes |
| `click(x, y, opts?)`, `mouseDown`, `mouseUp`, `hover(x, y)`, `wheel(x, y, deltaY = 1, deltaX = 0)` | mouse (`opts`: `button`, `shift`, `ctrl`, `meta`) |
| `resize(cols, rows)`, `rerender(el)`, `unmount()` | |
| `focused()` | focused `YElement` or `null` |
| `act(fn)` | run a state change (for example a captured setter), then render |
| `advance(ms)` | move the virtual clock forward, firing due app-clock timers in order (each in `act`, so a timer set by an effect of an earlier one still fires within the same call), then render |
| `now()` | virtual ms since the test started |
| `await flush(ms?)` | wait `ms` of real time for raw timers and async effects, advance the virtual clock by the same `ms`, then render |
| `toSVG({ title?, chrome = true, fontSize = 14, padding? })` | SVG screenshot: themed window frame, true colours, bold/italic/underline, box-drawing and block glyphs drawn as vectors |
| `exited`, `exitError` | whether `exit()` or Ctrl+C was triggered |

SVG snapshots of examples: `npm run example -- <name> --svg out.svg [--columns 80] [--rows 24] [--light] [--press tab,enter]`. Run an example in a real terminal: `npm run example -- <name>`. Examples live in `examples/<name>.tsx` and default-export a component.

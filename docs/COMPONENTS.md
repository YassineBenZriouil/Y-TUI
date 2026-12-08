# Y-TUI components

The reference for every component exported from `@ybz/y-tui`. Each section names the component and its props type, for example `ButtonProps`.

Conventions:

- **Optional props.** Every prop is optional unless it is marked **required**.
- **Colour props** take a `ColorValue`: a theme token (`'card'`, `'textMuted'`), a hex or `rgb()` / `rgba()` literal, or a named colour. The default is shown in parentheses, as in `borderColor` (`borderInput`).
- **Interactive components** mostly accept `autoFocus`, `tabIndex`, `id` and `disabled`; the tables below list exactly which. They work with both the mouse and the keyboard, and they show focus with the `focusRing` colour or the `selection` colour.
- **Controlled and uncontrolled.** Pass `value` and `onChange` to control a component, or `defaultValue` to let it keep its own state. For toggles the pair is `checked` / `defaultChecked`.
- **Motion.** Everything animated runs on the app clock and honours reduced motion (`render(el, { reducedMotion: true })`, `YTUI_REDUCED_MOTION=1` or `NO_MOTION`): it shows its end state and holds still. Timers that are not motion, such as toast auto-dismiss and tooltip delays, keep running. See [Motion hooks](#motion-hooks).
- **Choice options** (`ChoiceOption<V>`) are strings, or objects of the form `{ value, label?, description?, icon?, disabled? }`.

Contents: [Primitives](#primitives) · [Layout](#layout) · [Typography](#typography) · [Controls](#controls) · [Overlays](#overlays) · [Data](#data) · [Feedback](#feedback) · [Retro](#retro) · [Mascot](#mascot) · [Hooks](#hooks) · [Motion hooks](#motion-hooks) · [Phosphor themes](#phosphor-themes)

---

## Primitives

The core building blocks. Their full behaviour is specified in [CORE-CONTRACT.md](CORE-CONTRACT.md).

### `Box` (`BoxProps`)

A flexbox container. Its default `flexDirection` is `row`, as in CSS.

| Group | Props |
|---|---|
| Layout | `display`, `position`, `top` `right` `bottom` `left`, `width` `height` `minWidth` `minHeight` `maxWidth` `maxHeight` (cells or `'50%'`), `aspectRatio`, `flex`, `flexDirection`, `flexWrap`, `flexGrow`, `flexShrink`, `flexBasis`, `justifyContent`, `alignItems`, `alignSelf`, `alignContent`, `gap` `rowGap` `columnGap`, `padding*`, `margin*`, `overflow` |
| Paint | `bg` (alias `backgroundColor`), `backgroundClip` (`border-box` or `padding-box`, which you need for rounded borders with a fill), `color` (inherited), `borderStyle` (`single rounded double heavy dashed ascii none`), `borderColor` and per-side colours, `borderTop/Right/Bottom/Left` (set `false` to hide a side), `zIndex`, `scrollTop`, `scrollLeft` |
| Focus | `focusable`, `tabIndex`, `autoFocus`, `trapFocus`, `disabled`, `id` |
| Events | `onClick` `onMouseDown` `onMouseUp` `onMouseMove` `onMouseEnter` `onMouseLeave` `onWheel` `onKeyDown` `onPaste` `onFocus` `onBlur` `onFocusIn` `onFocusOut` `onLayout`, `pointerEvents` |

### `Text` (`TextProps`), `Newline`

Text and inline spans. A nested `Text` is a span that inherits styles from its parent.

| Prop | |
|---|---|
| `color`, `bg` | Text colour and background. |
| `bold` `italic` `underline` `dim` `strikethrough` `inverse` | Styles. |
| `wrap` | `wrap` (default), `truncate`, `truncate-start`, `truncate-middle` or `truncate-end`. |
| `align` | `left`, `center` or `right`. |
| `gradient` | Two or more colours, laid horizontally across the text. |
| `href` | Makes the text an OSC 8 terminal hyperlink. |

`<Newline count?>` inserts line breaks.

### `Spacer`

A `Box` with `flexGrow={1}`.

### `Portal` (`PortalProps`)

Renders its children into the overlay layer above the app, in a full-screen box that lets the mouse through. Prop: `zIndex`.

---

## Layout

### `Stack`, `HStack`, `VStack` (`StackProps`, `DirectionalStackProps`)

Flex stacks. They accept every `Box` prop, plus:

| Prop | |
|---|---|
| `direction` | `column` (the default for `Stack` and `VStack`), `row` (`HStack`), `row-reverse` or `column-reverse`. |
| `gap` | Cells between children. Default 0. |
| `align` | `start` `center` `end` `stretch` `baseline`, or any `alignItems` value. |
| `justify` | `start` `center` `end` `between` `around` `evenly`, or any `justifyContent` value. |
| `wrap` | Let children wrap onto new lines. |

### `Center` (`CenterProps`)

A `Box` that centres its children on both axes and grows to fill its parent.

### `Container` (`ContainerProps`)

A centred column. Takes `Box` props plus `maxWidth`: the maximum width in cells, padding included. Default 80.

### `Grid` (`GridProps`)

Rows of flex cells. Takes `Box` props except `flexDirection` and `flexWrap`, plus:

| Prop | |
|---|---|
| `columns` | A column count, or a track template such as `['1fr', '2fr', 20]`. Tracks can be a number of cells, `'Nfr'` or `'auto'`. Default 1. |
| `minItemWidth` | Fits as many columns of at least this width as there is room for, using the measured width. |
| `gap`, `rowGap`, `columnGap` | Spacing between cells. |
| `alignItems` | Vertical alignment within a row. Default `stretch`, which makes cells equal height. |

There are no row or column spans.

### `Divider` (`DividerProps`)

| Prop | |
|---|---|
| `orientation` | `horizontal` (default) or `vertical`. |
| `label`, `labelAlign` | Text inside a horizontal line. Alignment is `left`, `center` (default) or `right`. |
| `variant` | `single` (default), `double`, `heavy` or `dashed`. |
| `spacing` | Space before and after the line. |
| Colours | `color` (`borderInput`), `labelColor` (`textMuted`). |

### `ScrollView` (`ScrollViewProps`)

A vertical scroll container. It takes `Box` props plus the ones below. Arrow keys, Page Up / Page Down, Home and End scroll it while it has focus, and the mouse wheel scrolls it on hover.

| Prop | |
|---|---|
| `scrollTop` / `defaultScrollTop`, `onScroll` | Scroll offset in rows. |
| `scrollbar` | Show a scrollbar when the content overflows. Default true. |
| `wheelStep` | Rows per wheel notch. Default 2. |
| `focusable` | Whether Tab reaches it. Default true. |
| Colours | `thumbColor` (`textMuted`), `focusThumbColor` (`focusRing`), `trackColor` (`borderInput`). |

---

## Typography

### `BigText` (`BigTextProps`)

Large pixel-font text drawn with block characters. Long text wraps between words.

| Prop | |
|---|---|
| `children` or `text` | The text to draw. Lowercase letters are drawn as capitals, and unknown characters as `?`. |
| `size` | `xl` (about 3 rows), `2xl` (5 rows, the default) or `3xl` (7 rows). |
| `font` | `block` (default), `slim` or `shade` (with a drop shadow). |
| `align` | `left`, `center` or `right`. |
| `letterSpacing`, `lineGap` | Default 1 each. |
| `width` | Wrap width. Defaults to the measured parent width. |
| `margin*`, `alignSelf`, `flexShrink` | Layout. |
| Colours | `color` (inherited), `gradient` (two or more colours), `shadowColor` (`textGhost`), `bg`. |

The layout helpers `layoutBigText`, `measureBigText`, `FONT_5`, `FONT_7` and `BIG_TEXT_CHARSET` are also exported.

### `Heading` (`HeadingProps`)

| Prop | |
|---|---|
| `size` | `sm`, `md` (default) or `lg` are one row of bold text, and `lg` adds a rule under it. `xl`, `2xl` and `3xl` draw with `BigText`. |
| `align`, `letterSpacing`, `width`, `marginTop` `marginBottom` `marginX`, `alignSelf` | Layout. |
| `font` | For the big sizes: `block`, `slim` or `shade`. |
| Colours | `color` (`text`; `textSecondary` for `sm`), `gradient`, `shadowColor`, `ruleColor` (`borderInput`). |

### `Paragraph`, `Caption` (`ParagraphProps`, `CaptionProps`)

`Paragraph` is wrapping body copy in `textSecondary`. `Caption` is small print in `textMuted`. Both take `Text` props.

### `Label` (`LabelProps`)

An uppercase, letter-spaced micro label. Takes `Text` props plus `letterSpacing` (default 1).

### `Code` (`CodeProps`)

| Prop | |
|---|---|
| `variant` | `inline` (the default, a padded span) or `block` (a filled box, one line per `\n`). |
| Colours | `color` (`text`), `bg` (`active`). |

### `Kbd` (`KbdProps`)

A keyboard key chip. Pass `children` (`"Ctrl+K"`) or `keys` (`['Ctrl', 'Shift', 'P']`). Colours: `color` (`textSecondary`), `bg` (`active`), `separatorColor` (`textMuted`).

### `Link` (`LinkProps`)

| Prop | |
|---|---|
| `onClick` | Fires on a click, or on Enter / Space while the link has focus. |
| `href` | Writes an OSC 8 hyperlink that the terminal opens on Cmd+click or Ctrl+click. |
| `underline` | `hover` (default), `always` or `none`. |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `color` (`textSecondary`), `hoverColor` (`text`), `focusBg` (`active`), `disabledColor` (`textDisabled`). |

---

## Controls

### `Button` (`ButtonProps`)

| Prop | |
|---|---|
| `variant` | `primary` (filled), `secondary` (outlined, the default), `ghost` or `danger`. |
| `size` | `sm` (one row), `md` (default) or `lg`. |
| `onClick` | Fires on a click, or on Enter / Space. |
| `loading` | Shows a spinner and ignores clicks. |
| `icon`, `iconRight` | A glyph or element on either side of the label. |
| `width`, `fullWidth` | Width. |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `bg`, `color`, `borderColor`, `focusColor` (`focusRing`), `hoverBg` (`hover`), `pressedBg` (`active`). |

### `Card` (`CardProps`)

| Prop | |
|---|---|
| `variant` | `default` (card surface with a hairline edge), `outlined` or `elevated` (with a header band). |
| `eyebrow`, `title`, `subtitle`, `header`, `headerRight`, `footer`, `divider` | Header and footer slots. `header` replaces `eyebrow`, `title` and `subtitle`. |
| `interactive`, `onClick`, `selected` | Make the whole card one button. `onClick` implies `interactive`. |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| `width` `height` `minWidth` `maxWidth` `minHeight` `flexGrow` `flexShrink` `flexBasis` `alignSelf` | Layout. |
| `paddingX` (2), `paddingY` (1), `gap` (1), `flexDirection` (`column`), `borderStyle` | Spacing and edge. |
| Colours | `bg`, `borderColor`, `hoverBorderColor`, `focusColor`, `color`, `titleColor`, `mutedColor`, `selectedBg`, `selectedBorderColor`, `pressedBg`, `dividerColor`. |

### `TextInput` (`TextInputProps`)

A single-line field with a caret, word movement (Ctrl+←/→), word delete and paste.

| Prop | |
|---|---|
| `value` / `defaultValue`, `onChange`, `onSubmit` | `onSubmit` fires on Enter. |
| `label`, `placeholder`, `hint`, `error` | `error` takes a message, or `true` for only the red edge. |
| `mask`, `password` | Mask the text for passwords. `mask={true}` uses `•`. |
| `maxLength`, `readOnly`, `disabled`, `autoFocus`, `tabIndex`, `id` | |
| `prefix`, `suffix` | Content inside the field. |
| `variant` | `boxed` (the default, three rows) or `plain` (one row). |
| `blinkCaret` | Blink the block caret. It stays solid while you type, and always under reduced motion. Default true. |
| `width`, `flexGrow`, `onFocus`, `onBlur` | |
| Colours | `bg` (`recessed`), `color`, `borderColor` (`borderInput`), `focusColor`, `errorColor` (`danger`), `placeholderColor`, `cursorColor`, `labelColor`. |

### `TextArea` (`TextAreaProps`)

A multi-line field. Enter inserts a newline. `onSubmit` fires on Ctrl+S, and on Ctrl+Enter or Alt+Enter where the terminal reports those keys. Props are the same as `TextInput` without `mask`, `password`, `prefix`, `suffix`, `variant`, `onFocus` and `onBlur`, plus `rows` (default 4) and `showCount`. It keeps `blinkCaret`.

### `Checkbox` (`CheckboxProps`)

| Prop | |
|---|---|
| `checked` / `defaultChecked`, `onChange` | |
| `indeterminate` | Shows a `–` mark. |
| `label`, `description`, `error` | |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `color`, `boxColor` (`textMuted`), `checkedColor` (`primary`), `markColor` (`primaryText`), `focusColor`, `focusBg` (`selection`), `errorColor`, `errorTextColor`. |

### `RadioGroup` (`RadioGroupProps<V>`)

| Prop | |
|---|---|
| `options` | **Required.** |
| `value` / `defaultValue`, `onChange` | |
| `label`, `error` | |
| `direction` | `column` (default) or `row`. |
| `gap` | Spacing between options. |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `color`, `circleColor`, `checkedColor`, `markColor`, `focusColor`, `focusBg`, `errorTextColor`, `labelColor`. |

The arrow keys move the choice.

### `Switch` (`SwitchProps`)

| Prop | |
|---|---|
| `checked` / `defaultChecked`, `onChange` | |
| `label`, `labelPosition` | `labelPosition` is `left` or `right` (default). |
| `stateLabels` | For example `['On', 'Off']`. |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `color`, `onColor` (`primary`), `offColor` (`borderInput`), `knobOnColor`, `knobOffColor`, `focusBg`. |

### `SegmentedControl` (`SegmentedControlProps<V>`)

| Prop | |
|---|---|
| `options` | **Required.** |
| `value` / `defaultValue`, `onChange` | |
| `size` | `md` (rounded track, the default) or `sm`. |
| `fullWidth` | |
| `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `bg`, `borderColor`, `focusColor`, `pillColor`, `pillTextColor`, `focusPillColor`, `focusPillTextColor`, `color`. |

### `Tabs` (`TabsProps<V>`, `TabItem<V>`)

| Prop | |
|---|---|
| `items` | **Required.** Each item is `{ value, label, content?, icon?, badge?, disabled? }`. |
| `value` / `defaultValue`, `onChange` | |
| `variant` | `pills` (default) or `segmented`. |
| `gap`, `fullWidth`, `listRight`, `panelPaddingX`, `flexGrow` | |
| `autoFocus`, `tabIndex`, `id` | |
| Colours | `pillColor`, `pillTextColor`, `focusPillColor`, `focusPillTextColor`, `color`, `trackColor`, `borderColor`, `focusColor`. |

The arrow keys switch tabs while the tab list has focus.

### `Select` (`SelectProps<V>`)

A field that opens a menu in a portal.

| Prop | |
|---|---|
| `options` | **Required.** |
| `value` / `defaultValue`, `onChange` | |
| `placeholder` | Default `Select…`. |
| `label`, `hint`, `error` | |
| `searchable`, `emptyText` | `searchable` adds a filter row to the menu. |
| `maxVisible` | Visible rows before the menu scrolls. Default 8. |
| `onOpenChange`, `zIndex` (30) | |
| `width`, `flexGrow`, `disabled`, `autoFocus`, `tabIndex`, `id` | |
| Colours | `bg`, `color`, `borderColor`, `focusColor`, `errorColor`, `placeholderColor`, `labelColor`, `menuBg` (`surface`), `menuBorderColor`, `optionColor`, `highlightBg` (`selection`), `highlightColor`. |

---

## Overlays

### `Modal`, `Dialog` (`ModalProps`, `DialogProps`)

A dialog in a portal over a translucent scrim. It traps focus while open and returns focus to where it was when it closes.

| Prop | |
|---|---|
| `open` | Default true. You can also render the modal conditionally. |
| `onClose` | Called on Esc, on a click on the scrim, or on the `×` button. |
| `title`, `description`, `children`, `actions`, `footerLeft` | Content slots. |
| `size`, `width` | `size` is `sm` (40), `md` (56, the default), `lg` (76) or `full`. `width` overrides it. |
| `closeOnEsc`, `closeOnClickOutside`, `showClose` | |
| `powerOn` | A CRT power-on as it opens: the dialog starts as a thin strip showing its first line and unrolls to full height in about 180 ms. Focus and keys work from the first frame. Default true; instant under reduced motion. |
| `zIndex` | Default 20. |
| Colours | `bg` (`elevated`), `borderColor`, `scrimColor` (`scrim`), `titleColor`, `color` (`textSecondary`). |

### `ToastProvider` + `useToast()` (`ToastProviderProps`, `ToastApi`, `ToastOptions`)

Wrap the app in `<ToastProvider>`. `useToast()` returns these methods:

| Method | |
|---|---|
| `show(options or message)` | Shows a toast and returns its id. |
| `success`, `warning`, `error` | Shortcuts that set the variant. |
| `dismiss(id)`, `clear()` | Remove one toast, or all of them. |

`ToastOptions` fields: `message`, `title`, `variant` (`default`, `success`, `warning` or `error`), `duration` (`null` keeps the toast until it is dismissed), `action: { label, onClick }`, `id` (a toast with the same id is replaced and its timer starts over), `typed` and `voice` (override the provider's).

Provider props:

| Prop | |
|---|---|
| `position` | `top`, `top-left`, `top-right`, `bottom` (default), `bottom-left` or `bottom-right`. |
| `duration` | Default 3000 ms. |
| `errorDuration` | Default `null`: error toasts stay until dismissed. |
| `actionDuration` | Default 8000 ms. |
| `max` | Default 4. |
| `maxWidth` | Default 60. |
| `voice` | `icon` (default, `✓ ✕ ! •`) or `system`, a terse code in place of the icon: `OK`, `ERR`, `WARN`, `INFO` (`ToastVoice`). |
| `typed` | Type string messages out like a terminal reply. Instant under reduced motion. Default false. |
| `typeSpeed` | Milliseconds per typed character. Default 18. |
| `zIndex` | Default 40. |
| Colours | `bg`, `borderColor`, `color`, `errorColor`. |

Hovering a toast keeps it on screen.

### `Tooltip` (`TooltipProps`)

Shows a tip when the mouse hovers its children or when focus is inside them.

| Prop | |
|---|---|
| `content` | **Required.** |
| `placement` | `top` (default), `bottom`, `left` or `right`. It flips when there is no room. |
| `delay` | Hover delay. Default 400 ms. |
| `open` | Forces the tip open or closed. |
| `disabled`, `zIndex` (50) | |
| Colours | `bg` (`surface`), `color`, `borderColor`. |

---

## Data

### `Stat` (`StatProps`)

| Prop | |
|---|---|
| `label`, `value` | **Required.** |
| `unit` | Text after the value, such as `ms`. |
| `size` | `sm`, `md` or `lg` (the default, a 3-row number). |
| `delta`, `deltaLabel`, `deltaDanger` | Numbers get ▲ or ▼. |
| `trend` | Draws a sparkline. |
| `formatValue`, `width` | |
| Colours | `labelColor`, `valueColor`, `unitColor`, `deltaColor`, `trendColor`. |

### `Sparkline` (`SparklineProps`)

| Prop | |
|---|---|
| `data` | **Required.** |
| `width`, `height` | Each row adds 8 levels. |
| `min`, `max`, `zero` | Scale. |
| Colours | `color`, `lastColor`, `bg`. |

### `LineChart` (`LineChartProps`, `LineSeries`)

A braille line chart.

| Prop | |
|---|---|
| `series` | **Required.** Each series is `{ name, data, color?, lineStyle? }`, where `lineStyle` is `solid`, `dashed`, `dotted` or `dashdot`. |
| `width` (40), `height` (10) | |
| `min`, `max`, `zero` | Scale. |
| `xLabels`, `yTicks` (3), `formatY`, `axes`, `directLabels` | Axes and labels. |
| `title` | |
| Colours | `axisColor`, `labelColor`. |

### `BarChart` (`BarChartProps`, `BarChartItem`)

| Prop | |
|---|---|
| `data` | **Required.** Each item is `{ label, value, color? }`. |
| `orientation` | `horizontal` (default) or `vertical`. |
| `barLength` (30), `height` (8), `barWidth` (3) | Sizes. |
| `gap`, `compact` | Spacing between bars. |
| `max`, `showValues`, `formatValue`, `title` | |
| Colours | `barColor`, `trackColor` (`null` hides it), `labelColor`, `valueColor`, `hoverBg`. |

### `Table` (`TableProps<T>`, `TableColumn<T>`, `TableSort`)

A virtualised table with sorting and selection.

| Prop | |
|---|---|
| `columns` | **Required.** Each column is `{ key, header, accessor?, width?, flex?, minWidth?, align?, render?, format?, sortable?, compare?, color? }`. |
| `data` | **Required.** |
| `getRowKey`, `height`, `width` | |
| `selectionMode` | `single`, `multiple` or `none`. |
| `selectedKeys` / `defaultSelectedKeys`, `onSelectionChange` | |
| `onRowActivate` | Fires on Enter or a double click. |
| `sort` / `defaultSort`, `onSortChange`, `manualSort` | |
| `zebra`, `columnGap` (2), `emptyState`, `scrollbar` | |
| `autoFocus`, `disabled`, `tabIndex`, `id` | |
| Colours | `color`, `bg`, `headerColor`, `headerActiveColor`, `dividerColor`, `hoverBg`, `selectedBg`, `selectedColor`, `activeBg`, `zebraBg`, `markerColor`, `scrollbarColor`, `scrollbarTrackColor`. |

To sort, click a sortable header, or press `s` while the table has focus.

### `List` (`ListProps<T>`, `ListItemState`)

A virtualised list with type-ahead.

| Prop | |
|---|---|
| `items` | **Required.** |
| `renderItem(item, state)`, `getKey`, `getLabel`, `isDisabled` | |
| `height`, `itemHeight` (1), `width` | |
| `selectionMode` | `single`, `multiple` or `none`. |
| `selectedKeys` / `defaultSelectedKeys`, `onSelectionChange` | |
| `activeIndex` / `defaultActiveIndex`, `onActiveChange` | |
| `onSelect`, `onActivate` | |
| `typeAhead`, `scrollbar`, `emptyText` | |
| `autoFocus`, `disabled`, `tabIndex`, `id` | |
| Colours | `color`, `bg`, `hoverBg`, `selectedBg`, `selectedColor`, `activeBg`, `markerColor`, `mutedColor`, `scrollbarColor`, `scrollbarTrackColor`. |

### `KeyValue`, `DescriptionList` (`KeyValueProps`, `KeyValueItem`)

| Prop | |
|---|---|
| `items` | **Required.** Each item is `{ label, value, highlight? }`. |
| `layout` | `row` (default) or `stacked`. |
| `dividers`, `gap`, `width`, `labelWidth` | |
| Colours | `labelColor`, `valueColor`, `highlightColor`, `dividerColor`. |

---

## Feedback

### `ProgressBar` (`ProgressBarProps`)

| Prop | |
|---|---|
| `value`, `max` (100) | |
| `appearance` | `smooth` (default, solid blocks with eighth-cell edges), `ascii` (`[#####.....]`, brackets included in the width) or `blocks` (`█████░░░░░`). |
| `indeterminate`, `animated`, `loopDuration` | For work of unknown length. Still under reduced motion. |
| `label` | |
| `showValue` | `percent` (default), `fraction` or `false`. |
| `valueText` | Custom value text. |
| `width`, `height` | |
| `variant` | `default`, `done`, `waiting` or `danger`. |
| Colours | `fillColor`, `trackColor` (`null` hides it), `emptyColor` (`textMuted`, the empty cells and brackets of `ascii` and `blocks`), `labelColor`, `valueColor`. |

### `Spinner` (`SpinnerProps`, `SPINNERS`)

| Prop | |
|---|---|
| `variant` | `blocks` (default, the retro quadrant scan `▖▘▝▗`), `classic` (`\|/-\`), `scanner` (`[=   ]`), `ellipsis`, `line`, `dots`, `arc`, `circle`, `bounce`, `bar` or `pulse` (`SpinnerVariant`). |
| `frames`, `interval` | Custom animation. |
| `label`, `paused` | Paused, or under reduced motion, it holds its first frame. |
| Colours | `color`, `labelColor`. |

### `Badge`, `Tag` (`BadgeProps`, `TagProps`)

| Prop | |
|---|---|
| `variant` | `default`, `solid`, `outline`, `muted`, `strong` or `danger`. |
| `bordered`, `icon` | |
| Colours | `color`, `bg`, `borderColor`. |

`Tag` adds `onRemove` (removed with Backspace, Delete or Enter, or a click on `×`), `onClick`, `disabled` and `focusColor`.

### `Alert`, `Callout` (`AlertProps`)

| Prop | |
|---|---|
| `variant` | `info` (default), `success`, `warning` or `error`. Only `error` is red. |
| `title`, `children`, `actions` | |
| `icon` | `null` hides the icon. |
| `voice` | `icon` (default, `i ✓ ! ✕`) or `system`, a terse code in place of the icon: `INFO`, `OK`, `WARN`, `ERR`. |
| `appearance` | `box` (default) or `bar`. |
| `onClose` | Shows a `×` button. |
| `width` | |
| Colours | `bg`, `borderColor`, `iconColor`, `titleColor`, `color`. |

### `Skeleton` (`SkeletonProps`)

| Prop | |
|---|---|
| `width`, `height` | |
| `lines`, `gap` | Draw several text lines instead of one block. |
| `animated` | Pulse between two greys. Default false; still under reduced motion. |
| Colours | `color`, `pulseColor`. |

### `EmptyState` (`EmptyStateProps`)

| Prop | |
|---|---|
| `title` | Default `NO DATA.` (exported as `EMPTY_STATE_TITLE`). |
| `description`, `actions` | |
| `align` | `left` (default) or `center`. |
| `mascot` | Show Bit (`sm`) beside the text: `true` (sad) or a mood such as `sleeping`. Default false. Ignored when `compact`. |
| `compact`, `width` | `compact` is one muted line. |
| Colours | `titleColor`, `color`, `mascotColor` (`textMuted`). |

---

## Retro

Components for the retro workstation feel. They run on the app clock, so `renderTest` drives them with `t.advance(ms)`, and under reduced motion they show their end state.

### `BootSequence` (`BootSequenceProps`, `BootLine`, `DEFAULT_BOOT_LINES`)

A power-on log: a title, a memory check counting up, module lines ending in `OK`, then `READY.` and a blinking cursor. Any key or a click skips it, and reduced motion skips it from the start. Once finished it renders `children`.

```tsx
<BootSequence lines={['NETWORK', { label: 'CACHE', status: 'WARM' }]}>
  <App />
</BootSequence>
```

| Prop | |
|---|---|
| `title`, `subtitle` | First lines. `title` defaults to `Y-TUI SYSTEM v0.1.0`. |
| `memory` | Memory to count up to, in K. `false` skips the check. Default 65536. |
| `loadingText` | Header above the module lines. `null` hides it. Default `> LOADING MODULES…`. |
| `lines` | Module lines. Each `BootLine` is a label (status `OK`) or `{ label, status? }`, where `status: null` shows none. Default `CORE`, `LAYOUT`, `THEME`, `INPUT`, `COMPONENTS`. |
| `readyText` | Default `READY.` |
| `lineDelay` (110), `memoryDuration` (500), `hold` (600) | Timing in ms. `hold` is how long `READY.` stays before the sequence finishes. |
| `width` | Width of a module line, dot leader and status included. Default 34. |
| `skippable` | Any key or a click finishes at once. Default true. |
| `onDone` | Called once when it finishes: played out, skipped, or at once under reduced motion. |
| `children` | Rendered in place of the log once finished. Without children the finished log stays. |
| Colours | `color` (inherited), `mutedColor` (`textMuted`, dot leaders), `statusColor` (inherited), `cursorColor` (inherited). |

### `Typewriter` (`TypewriterProps`)

Types text out one character (grapheme) at a time. Changing `text` starts over.

| Prop | |
|---|---|
| `text` | **Required.** `\n` breaks lines. |
| `speed` | Milliseconds per character. Default 35. |
| `delay` | Wait before the first character, in ms. Default 0. |
| `instant` | Show the whole text at once, as under reduced motion. Default false. |
| `cursor` | `'typing'` (default, only while typing), `true` (a block), a `CursorShape`, or `false`. |
| `onDone` | Called once when the whole text is shown. |
| `bold`, `dim`, `wrap` (`wrap`) | Text style. |
| Colours | `color` (inherited), `cursorColor` (the text colour). |

### `Cursor` (`CursorProps`, `CursorShape`, `CURSOR_SHAPES`)

A blinking text cursor. It is a `Text`, so it can sit at the end of a line, and it keeps its cell while off so nothing shifts.

| Prop | |
|---|---|
| `shape` | `block` (default, `█`), `bar` (`▌`) or `underline` (`_`). |
| `char` | A custom one-cell glyph. Overrides `shape`. |
| `blink` | Default true. Always steady under reduced motion. |
| `interval` | Milliseconds per on or off phase. Default 530. |
| Colours | `color` (inherited). |

### `Marquee` (`MarqueeProps`)

A one-line ticker that scrolls its message right to left. Text that fits does not scroll. Under reduced motion it stays still and truncates with an ellipsis.

| Prop | |
|---|---|
| `text`, `width` | **Required.** `width` is the visible width in cells. |
| `speed` | Milliseconds per one-cell step. Default 120. |
| `separator` | Between repeats. Default `   ·   `. |
| `paused` | Stop scrolling and show the start. Default false. |
| `bold`, `dim` | Text style. |
| Colours | `color` (inherited). |

---

## Mascot

### `Mascot`, `Bit` (`MascotProps`, `MascotMood`, `MascotSize`)

Bit, the Y-TUI mascot: a tiny CRT workstation drawn in block glyphs. `Bit` is an alias of `Mascot`. Clicking pokes it: `onClick` fires, and Bit looks startled, then winks.

```tsx
<Mascot mood="thinking" say="> LOADING MODULES…" />
<Bit size="sm" mood="happy" />
```

| Prop | |
|---|---|
| `mood` | `idle` (default, blinks now and then), `thinking` (scans its eyes), `loading` (a bar runs across its screen), `happy`, `sad`, `sleeping` (with a drifting `zZ`), `surprised` or `wink`. |
| `size` | `sm` (4 rows), `md` (6 rows, the default) or `lg` (9 rows). |
| `animated` | Run the blink, eye scan, loading bar, `zZ`, typed speech and cursor blink. Default true. With `false`, or under reduced motion, Bit is one still frame and speech appears at once. |
| `say` | A line for a speech bubble, best in the system voice (`READY.`, `ERR 404: NOTHING HERE YET`). |
| `typing` | Type the speech out (only when animated). Default true. |
| `typeSpeed` | Milliseconds per typed character. Default 35. |
| `cursor` | A block cursor after the speech. It blinks when animated. Default true. |
| `bubbleWidth` | Wrap width of the speech, in columns. Default 28. |
| `onClick` | Called after the poke reaction starts. |
| Colours | `color` (`text`, the case), `screen` (`bg`), `faceColor` (`color`), `detailColor` (`textMuted`, the power LED and `zZ`), `bubbleColor` (`text`), `bubbleBorderColor` (`textMuted`). |

---

## Hooks

| Hook | Returns |
|---|---|
| `useApp()` | `{ exit(error?) }` |
| `useInput(handler, { isActive?, global? })` | Nothing. The handler receives a `KeyEvent` (`key`, `text`, `ctrl`, `meta`, `shift`, `stopPropagation()`, `preventDefault()`). |
| `useFocus({ autoFocus?, disabled?, tabIndex?, id? })` | `{ isFocused, focusProps, ref, focus(), blur() }`. Spread `focusProps` on a `Box`. |
| `useFocusManager()` | `{ focused, focusNext(), focusPrevious(), focus(idOrElement), blur() }` |
| `useHover()` | `[hovered, { onMouseEnter, onMouseLeave }]` |
| `useTerminalSize()` | `{ columns, rows }` |
| `useTheme()` | The nearest `Theme`. |
| `useToast()` | See [ToastProvider](#toastprovider--usetoast-toastproviderprops-toastapi-toastoptions). |
| `measureElement(el)` | `{ x, y, width, height }` from the last frame. This is a function, not a hook. |

## Motion hooks

Every timer and animation runs on the app clock owned by the renderer: real time under `render`, virtual time under `renderTest` (it moves only on `t.advance(ms)`). Pending timers are cancelled when the app unmounts.

| Hook | Returns |
|---|---|
| `useAnimation({ duration, delay?, easing?, loop?, active?, fps?, onDone? })` | `{ progress, linear, elapsed, done, restart() }` (`UseAnimationOptions`, `Animation`). `progress` is eased, 0 to 1, and is computed from elapsed time. `easing` is a name (`linear` by default) or a function. `loop` repeats forever. `active: false` holds it at the start, and turning it back on restarts. `fps` defaults to 30. Under reduced motion it is at its end state from the first render and `onDone` fires once. |
| `useInterval(callback, ms)` | Nothing. Calls `callback` every `ms`; `null` pauses. It is a timer, not an animation, so check `useReducedMotion()` yourself when it drives motion. |
| `useTimeout(callback, ms)` | Nothing. Calls `callback` once, `ms` after mount or after `ms` changes from `null`; `null` cancels. |
| `useReducedMotion()` | `true` when the app runs with reduced motion. |
| `easings` | Not a hook: `linear`, `easeIn`, `easeOut`, `easeInOut` (cubic) and `steps(n)` (`Easing`, `EasingName`). |
| `detectReducedMotion(env)` | Not a hook: the environment check `render` uses. `YTUI_REDUCED_MOTION=1` or a non-empty `NO_MOTION` turn it on; `YTUI_REDUCED_MOTION=0` forces it off. |

---

## Phosphor themes

Opt-in monochrome CRT themes. The defaults stay YBZ black and white.

| Export | |
|---|---|
| `phosphorAmber` | Amber phosphor (P3), `#ffb000`. |
| `phosphorGreen` | Green phosphor (P1), `#33ff66`. |
| `createPhosphorTheme(name, color, danger?)` | Builds a theme from `ybzDark` in which every text, surface, border, primary and focus token is a brightness tier of `color` (`#rrggbb`). `danger` keeps the YBZ red unless you pass another. |

Use them like any theme: `render(<App />, { theme: phosphorGreen })` or `<ThemeProvider theme={phosphorAmber}>`.

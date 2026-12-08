# Y-TUI components

The reference for every component exported from `@ybz/y-tui`. Each section names the component and its props type, for example `ButtonProps`.

Conventions:

- **Optional props.** Every prop is optional unless it is marked **required**.
- **Colour props** take a `ColorValue`: a theme token (`'card'`, `'textMuted'`), a hex or `rgb()` / `rgba()` literal, or a named colour. The default is shown in parentheses, as in `borderColor` (`borderInput`).
- **Interactive components** mostly accept `autoFocus`, `tabIndex`, `id` and `disabled`; the tables below list exactly which. They work with both the mouse and the keyboard, and they show focus with the `focusRing` colour or the `selection` colour.
- **Controlled and uncontrolled.** Pass `value` and `onChange` to control a component, or `defaultValue` to let it keep its own state. For toggles the pair is `checked` / `defaultChecked`.
- **Choice options** (`ChoiceOption<V>`) are strings, or objects of the form `{ value, label?, description?, icon?, disabled? }`.

Contents: [Primitives](#primitives) · [Layout](#layout) · [Typography](#typography) · [Controls](#controls) · [Overlays](#overlays) · [Data](#data) · [Feedback](#feedback) · [Hooks](#hooks)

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
| `width`, `flexGrow`, `onFocus`, `onBlur` | |
| Colours | `bg` (`recessed`), `color`, `borderColor` (`borderInput`), `focusColor`, `errorColor` (`danger`), `placeholderColor`, `cursorColor`, `labelColor`. |

### `TextArea` (`TextAreaProps`)

A multi-line field. Enter inserts a newline. `onSubmit` fires on Ctrl+S, and on Ctrl+Enter or Alt+Enter where the terminal reports those keys. Props are the same as `TextInput` without `mask`, `password`, `prefix`, `suffix`, `variant`, `onFocus` and `onBlur`, plus `rows` (default 4) and `showCount`.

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
| `zIndex` | Default 20. |
| Colours | `bg` (`elevated`), `borderColor`, `scrimColor` (`scrim`), `titleColor`, `color` (`textSecondary`). |

### `ToastProvider` + `useToast()` (`ToastProviderProps`, `ToastApi`, `ToastOptions`)

Wrap the app in `<ToastProvider>`. `useToast()` returns these methods:

| Method | |
|---|---|
| `show(options or message)` | Shows a toast and returns its id. |
| `success`, `warning`, `error` | Shortcuts that set the variant. |
| `dismiss(id)`, `clear()` | Remove one toast, or all of them. |

`ToastOptions` fields: `message`, `title`, `variant` (`default`, `success`, `warning` or `error`), `duration` (`null` keeps the toast until it is dismissed), `action: { label, onClick }`, `id`.

Provider props:

| Prop | |
|---|---|
| `position` | `top`, `top-left`, `top-right`, `bottom` (default), `bottom-left` or `bottom-right`. |
| `duration` | Default 3000 ms. |
| `errorDuration` | Default `null`: error toasts stay until dismissed. |
| `actionDuration` | Default 8000 ms. |
| `max` | Default 4. |
| `maxWidth` | Default 60. |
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
| `indeterminate`, `animated`, `loopDuration` | For work of unknown length. |
| `label` | |
| `showValue` | `percent` (default), `fraction` or `false`. |
| `valueText` | Custom value text. |
| `width`, `height` | |
| `variant` | `default`, `done`, `waiting` or `danger`. |
| Colours | `fillColor`, `trackColor` (`null` hides it), `labelColor`, `valueColor`. |

### `Spinner` (`SpinnerProps`, `SPINNERS`)

| Prop | |
|---|---|
| `variant` | `dots` (default), `line`, `arc`, `circle`, `bounce`, `blocks`, `bar` or `pulse`. |
| `frames`, `interval` | Custom animation. |
| `label`, `paused` | |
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
| `appearance` | `box` (default) or `bar`. |
| `onClose` | Shows a `×` button. |
| `width` | |
| Colours | `bg`, `borderColor`, `iconColor`, `titleColor`, `color`. |

### `Skeleton` (`SkeletonProps`)

| Prop | |
|---|---|
| `width`, `height` | |
| `lines`, `gap` | Draw several text lines instead of one block. |
| `animated` | |
| Colours | `color`, `pulseColor`. |

### `EmptyState` (`EmptyStateProps`)

| Prop | |
|---|---|
| `title` | **Required.** |
| `description`, `actions` | |
| `align` | `left` (default) or `center`. |
| `compact`, `width` | |
| Colours | `titleColor`, `color`. |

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

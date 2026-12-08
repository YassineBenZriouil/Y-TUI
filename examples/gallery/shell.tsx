import { spawn } from 'node:child_process';
import type { ReactNode } from 'react';
import {
  Badge,
  BigText,
  Box,
  Kbd,
  Link,
  SegmentedControl,
  Spacer,
  Text,
  stringWidth,
  useFocus,
  useHover,
  type KeyEvent,
} from '../../src/index.js';
import { DUSK_GRADIENT, THEME_IDS, THEME_LABELS, type ThemeId } from './themes.js';

export const NAV_ID = 'gallery-nav';
export const SITE = 'ybz.vercel.app';
export const SITE_URL = `https://${SITE}`;

export interface NavItem {
  label: string;
  icon: string;
  group?: string | undefined;
}

/** Open the credit link in the default browser (best effort, never throws). */
export function openSite(): void {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
  try {
    const child = spawn(cmd, [SITE_URL], { stdio: 'ignore', detached: true });
    child.on('error', () => undefined);
    child.unref();
  } catch {
    // No browser available: the link text is still shown.
  }
}

// ---------------------------------------------------------------------------
// Header

export type HeaderSize = '2xl' | 'xl' | 'line';

export function Header({
  size,
  themeId,
  onThemeChange,
  showThemeSwitch,
}: {
  size: HeaderSize;
  themeId: ThemeId;
  onThemeChange: (id: ThemeId) => void;
  showThemeSwitch: boolean;
}): ReactNode {
  const gradient = themeId === 'custom' ? DUSK_GRADIENT : undefined;
  const themeSwitch = showThemeSwitch ? (
    <SegmentedControl<ThemeId>
      size="sm"
      tabIndex={-1}
      options={THEME_IDS.map((id) => ({ value: id, label: THEME_LABELS[id] }))}
      value={themeId}
      onChange={onThemeChange}
    />
  ) : null;

  if (size === 'line') {
    return (
      <Box height={1} flexShrink={0} paddingX={2} bg="surface">
        <Text bold gradient={gradient}>
          YTUI
        </Text>
        <Text color="textMuted"> · component gallery</Text>
      </Box>
    );
  }
  return (
    <Box
      flexShrink={0}
      paddingX={3}
      paddingTop={1}
      paddingBottom={size === '2xl' ? 1 : 0}
      columnGap={4}
      alignItems="center"
      borderStyle="single"
      borderColor="border"
      borderTop={false}
      borderLeft={false}
      borderRight={false}
    >
      <BigText size={size} gradient={gradient} flexShrink={0}>
        YTUI
      </BigText>
      <Box flexDirection="column" flexShrink={1} overflow="hidden">
        <Text bold wrap="truncate">
          React for the terminal.
        </Text>
        <Text color="textMuted" wrap="truncate">
          Cards, big type, inputs, charts and themes.
        </Text>
        {size === '2xl' ? (
          <Box columnGap={1} marginTop={1}>
            <Badge variant="solid">v0.1.0</Badge>
            <Badge>flexbox</Badge>
            <Badge>truecolor</Badge>
            <Badge>mouse</Badge>
          </Box>
        ) : null}
      </Box>
      <Spacer />
      {themeSwitch}
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Sidebar

function NavRow({
  item,
  index,
  selected,
  navFocused,
  iconsOnly,
  onSelect,
}: {
  item: NavItem;
  index: number;
  selected: boolean;
  navFocused: boolean;
  iconsOnly: boolean;
  onSelect: (index: number) => void;
}): ReactNode {
  const [hovered, hoverProps] = useHover();
  // Selection is a fill and a weight shift (YBZ, no accent bar). While the sidebar
  // holds keyboard focus the selected row inverts so focus is always visible.
  const bg = selected ? (navFocused ? 'primary' : 'active') : hovered ? 'hover' : undefined;
  const color = selected ? (navFocused ? 'primaryText' : 'text') : hovered ? 'textSecondary' : 'textMuted';
  const iconColor = selected ? (navFocused ? 'primaryText' : 'iconActive') : 'iconInactive';
  return (
    <Box
      {...hoverProps}
      height={1}
      flexShrink={0}
      paddingX={iconsOnly ? 2 : 1}
      columnGap={1}
      bg={bg}
      onClick={() => {
        onSelect(index);
      }}
    >
      <Text color={iconColor}>{item.icon}</Text>
      {iconsOnly ? null : (
        <>
          <Box flexGrow={1} flexShrink={1} overflow="hidden">
            <Text color={color} bold={selected} wrap="truncate">
              {item.label}
            </Text>
          </Box>
          <Text color={selected ? color : 'textGhost'} dim={!selected}>
            {String(index + 1)}
          </Text>
        </>
      )}
    </Box>
  );
}

export function Sidebar({
  items,
  index,
  onSelect,
  width,
  iconsOnly,
  showGroups,
  themeId,
  onToggleTheme,
}: {
  items: readonly NavItem[];
  index: number;
  onSelect: (index: number) => void;
  width: number;
  iconsOnly: boolean;
  showGroups: boolean;
  themeId: ThemeId;
  onToggleTheme: () => void;
}): ReactNode {
  const { isFocused, focusProps } = useFocus({ autoFocus: true, id: NAV_ID });
  const [toggleHovered, toggleHoverProps] = useHover();
  const onKeyDown = (e: KeyEvent): void => {
    const last = items.length - 1;
    const to: Record<string, number> = { up: index <= 0 ? last : index - 1, down: index >= last ? 0 : index + 1, home: 0, end: last };
    const next = to[e.key];
    if (next === undefined) return;
    onSelect(next);
    e.stopPropagation();
    e.preventDefault();
  };

  const rows: ReactNode[] = [];
  let group: string | undefined;
  items.forEach((item, i) => {
    if (showGroups && !iconsOnly && item.group !== group) {
      group = item.group;
      if (group !== undefined) {
        rows.push(
          <Box key={`g-${group}`} height={1} flexShrink={0} paddingX={1} marginTop={1}>
            <Text color="textGhost" bold wrap="truncate">
              {group.toUpperCase()}
            </Text>
          </Box>,
        );
      }
    }
    rows.push(<NavRow key={item.label} item={item} index={i} selected={i === index} navFocused={isFocused} iconsOnly={iconsOnly} onSelect={onSelect} />);
  });

  // The footer row names the mode you switch to (YBZ theme toggle).
  const next = themeId === 'dark' ? 'Light' : themeId === 'light' ? 'Dusk' : 'Dark';
  return (
    <Box
      {...focusProps}
      onKeyDown={onKeyDown}
      width={width}
      flexShrink={0}
      flexDirection="column"
      bg="surface"
      borderStyle="single"
      borderColor="border"
      borderTop={false}
      borderBottom={false}
      borderLeft={false}
      paddingX={iconsOnly ? 0 : 1}
      paddingY={showGroups ? 1 : 0}
      overflow="hidden"
    >
      {iconsOnly ? null : (
        <Box height={1} flexShrink={0} paddingX={1}>
          <Text color={isFocused ? 'text' : 'textGhost'} bold wrap="truncate">
            COMPONENTS
          </Text>
        </Box>
      )}
      {rows}
      <Spacer />
      <Box
        {...toggleHoverProps}
        height={1}
        flexShrink={0}
        paddingX={iconsOnly ? 2 : 1}
        columnGap={1}
        bg={toggleHovered ? 'hover' : undefined}
        onClick={onToggleTheme}
      >
        <Text color="textGhost">{themeId === 'dark' ? '☀' : '◐'}</Text>
        {iconsOnly ? null : (
          <Text color={toggleHovered ? 'textSecondary' : 'textMuted'} wrap="truncate">
            {`${next} theme`}
          </Text>
        )}
      </Box>
    </Box>
  );
}

// ---------------------------------------------------------------------------
// Footer

const HINTS: readonly (readonly [string, string])[] = [
  ['↑↓', 'browse'],
  ['1-9', 'jump'],
  ['tab', 'focus'],
  ['t', 'theme'],
  ['esc', 'sidebar'],
  ['q', 'quit'],
];

export function Footer({ columns }: { columns: number }): ReactNode {
  const credit = `made by ${SITE}`;
  let room = columns - 4 - stringWidth(credit) - 2;
  const shown: (readonly [string, string])[] = [];
  for (const h of HINTS) {
    const w = stringWidth(h[0]) + 2 + 1 + stringWidth(h[1]) + 2;
    if (w > room) break;
    room -= w;
    shown.push(h);
  }
  return (
    <Box height={1} flexShrink={0} paddingX={2} bg="surface" columnGap={2} overflow="hidden">
      {shown.map(([key, label]) => (
        <Box key={key} columnGap={1} flexShrink={0}>
          <Kbd bg="active">{key}</Kbd>
          <Text color="textMuted">{label}</Text>
        </Box>
      ))}
      <Spacer />
      <Box flexShrink={0}>
        <Text color="textGhost">made by </Text>
        <Link onClick={openSite} href={SITE_URL} color="textSecondary">
          {SITE}
        </Link>
      </Box>
    </Box>
  );
}

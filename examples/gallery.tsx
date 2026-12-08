import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import {
  Box,
  Caption,
  Heading,
  ScrollView,
  ThemeProvider,
  ToastProvider,
  useApp,
  useFocusManager,
  useInput,
  useTerminalSize,
  useTheme,
} from '../src/index.js';
import { GalleryContext, type GalleryState } from './gallery/context.js';
import { Cards } from './gallery/sections/cards.js';
import { Controls } from './gallery/sections/controls.js';
import { Data } from './gallery/sections/data.js';
import { Feedback } from './gallery/sections/feedback.js';
import { Layout } from './gallery/sections/layout.js';
import { Overlays } from './gallery/sections/overlays.js';
import { Overview } from './gallery/sections/overview.js';
import { ThemeSection } from './gallery/sections/theme.js';
import { Typography } from './gallery/sections/typography.js';
import { Footer, Header, NAV_ID, Sidebar, type HeaderSize, type NavItem } from './gallery/shell.js';
import { THEMES, nextTheme, type ThemeId } from './gallery/themes.js';

interface Section extends NavItem {
  description: string;
  Component: ComponentType;
}

const SECTIONS: readonly Section[] = [
  { label: 'Overview', icon: '⌂', description: 'What YTUI is, how to install it, and a live counter.', Component: Overview },
  { label: 'Typography', icon: '¶', group: 'Basics', description: 'Big block type, headings, body copy, code, keys and links.', Component: Typography },
  { label: 'Layout', icon: '▦', group: 'Basics', description: 'Flexbox stacks, responsive grids, dividers and scroll views.', Component: Layout },
  { label: 'Cards', icon: '▢', group: 'Basics', description: 'Default, outlined and elevated cards, and selectable ones.', Component: Cards },
  { label: 'Controls', icon: '◉', group: 'Interactive', description: 'Buttons, fields, selects, checkboxes, switches, radios and tabs.', Component: Controls },
  { label: 'Overlays', icon: '❐', group: 'Interactive', description: 'Modals, toasts and tooltips, rendered in portals above the app.', Component: Overlays },
  { label: 'Data', icon: '▤', group: 'Display', description: 'Stats, line and bar charts, a sortable table and a virtual list.', Component: Data },
  { label: 'Feedback', icon: '◌', group: 'Display', description: 'Progress, spinners, badges, tags, alerts, skeletons and empty states.', Component: Feedback },
  { label: 'Theme', icon: '◐', group: 'Style', description: 'YBZ dark and light, and a custom theme made with createTheme.', Component: ThemeSection },
];

function App({ themeId, setThemeId }: { themeId: ThemeId; setThemeId: (id: ThemeId) => void }): ReactNode {
  const { exit } = useApp();
  const { columns, rows } = useTerminalSize();
  const focus = useFocusManager();
  const [index, setIndex] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  const sidebarWidth = columns >= 100 ? 24 : columns >= 64 ? 20 : 6;
  const iconsOnly = sidebarWidth < 10;
  const headerSize: HeaderSize = rows >= 34 && columns >= 90 ? '2xl' : rows >= 22 && columns >= 60 ? 'xl' : 'line';
  const narrow = columns - sidebarWidth < 80;
  const contentWidth = Math.max(10, columns - sidebarWidth - (narrow ? 5 : 8));

  const go = (i: number): void => {
    setIndex(i);
    focus.focus(NAV_ID);
  };

  useInput(
    (e) => {
      if (e.ctrl || e.meta) return;
      if (e.key === 'q') exit();
      else if (e.key === 't') setThemeId(nextTheme(themeId));
      else if (e.key === 'escape') focus.focus(NAV_ID);
      else if (/^[1-9]$/.test(e.key) && Number(e.key) <= SECTIONS.length) go(Number(e.key) - 1);
    },
    { isActive: !modalOpen },
  );

  const state = useMemo<GalleryState>(() => ({ themeId, setThemeId, narrow, contentWidth, modalOpen, setModalOpen }),
    [themeId, setThemeId, narrow, contentWidth, modalOpen],
  );
  const section = SECTIONS[index] ?? SECTIONS[0];
  if (section === undefined) return null;
  const { Component } = section;

  return (
    <GalleryContext.Provider value={state}>
      <Box flexDirection="column" width="100%" height="100%" bg="bg" color="text">
        <Header size={headerSize} themeId={themeId} onThemeChange={setThemeId} showThemeSwitch={columns >= 100} />
        <Box flexGrow={1} flexShrink={1} minHeight={0}>
          <Sidebar
            items={SECTIONS}
            index={index}
            onSelect={setIndex}
            width={sidebarWidth}
            iconsOnly={iconsOnly}
            showGroups={rows >= 30}
            themeId={themeId}
            onToggleTheme={() => {
              setThemeId(nextTheme(themeId));
            }}
          />
          <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0} paddingLeft={narrow ? 2 : 3} paddingTop={rows >= 30 ? 1 : 0}>
            <Box flexDirection="column" flexShrink={0} paddingRight={narrow ? 2 : 3}>
              <Heading size="lg">{section.label}</Heading>
              {rows >= 30 ? <Caption wrap="truncate">{section.description}</Caption> : null}
            </Box>
            <ScrollView key={section.label} flexGrow={1} flexShrink={1} marginTop={1} paddingRight={1} wheelStep={3}>
              <Box flexDirection="column" flexShrink={0} paddingRight={narrow ? 0 : 1} paddingBottom={1}>
                <Component />
              </Box>
            </ScrollView>
          </Box>
        </Box>
        <Footer columns={columns} />
      </Box>
    </GalleryContext.Provider>
  );
}

/**
 * The YTUI component gallery: every component, live. `npm run example -- gallery`.
 * ↑↓ or click the sidebar, 1-9 jump to a section, Tab moves into a section, Esc returns
 * to the sidebar, t cycles Dark / Light / Dusk (a createTheme custom theme), q quits.
 */
export default function Gallery(): ReactNode {
  const outer = useTheme();
  const [themeId, setThemeId] = useState<ThemeId>(outer.mode === 'light' ? 'light' : 'dark');
  return (
    <ThemeProvider theme={THEMES[themeId]}>
      <ToastProvider>
        <App themeId={themeId} setThemeId={setThemeId} />
      </ToastProvider>
    </ThemeProvider>
  );
}

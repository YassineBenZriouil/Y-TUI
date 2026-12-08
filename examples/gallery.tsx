import { useCallback, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import {
  BootSequence,
  Box,
  Caption,
  ScrollView,
  Text,
  ThemeProvider,
  ToastProvider,
  useApp,
  useFocusManager,
  useInput,
  useTerminalSize,
  useTheme,
  type MascotMood,
} from '../src/index.js';
import { GalleryContext, type GalleryState } from './gallery/context.js';
import { Cards } from './gallery/sections/cards.js';
import { Controls } from './gallery/sections/controls.js';
import { Data } from './gallery/sections/data.js';
import { Feedback } from './gallery/sections/feedback.js';
import { Layout } from './gallery/sections/layout.js';
import { Overlays } from './gallery/sections/overlays.js';
import { Overview } from './gallery/sections/overview.js';
import { Retro } from './gallery/sections/retro.js';
import { ThemeSection } from './gallery/sections/theme.js';
import { Typography } from './gallery/sections/typography.js';
import { BOOT_LINES, BOOT_TIMING, GalleryBit, SECTION_LINES, SectionTitle, type BitEvent } from './gallery/personality.js';
import { Footer, Header, NAV_ID, Sidebar, type HeaderSize, type NavItem } from './gallery/shell.js';
import { THEMES, nextTheme, type ThemeId } from './gallery/themes.js';

interface Section extends NavItem {
  description: string;
  Component: ComponentType;
}

const SECTIONS: readonly Section[] = [
  { label: 'Overview', icon: '⌂', description: 'What Y-TUI is, how to install it, and a live counter.', Component: Overview },
  { label: 'Typography', icon: '¶', group: 'Basics', description: 'Big block type, headings, body copy, code, keys and links.', Component: Typography },
  { label: 'Layout', icon: '▦', group: 'Basics', description: 'Flexbox stacks, responsive grids, dividers and scroll views.', Component: Layout },
  { label: 'Cards', icon: '▢', group: 'Basics', description: 'Default, outlined and elevated cards, and selectable ones.', Component: Cards },
  { label: 'Controls', icon: '◉', group: 'Interactive', description: 'Buttons, fields, selects, checkboxes, switches, radios and tabs.', Component: Controls },
  { label: 'Overlays', icon: '❐', group: 'Interactive', description: 'Modals, toasts and tooltips, rendered in portals above the app.', Component: Overlays },
  { label: 'Data', icon: '▤', group: 'Display', description: 'Stats, line and bar charts, a sortable table and a virtual list.', Component: Data },
  { label: 'Feedback', icon: '◌', group: 'Display', description: 'Progress, spinners, badges, tags, alerts, skeletons and empty states.', Component: Feedback },
  { label: 'Theme', icon: '◐', group: 'Style', description: 'YBZ dark and light, a custom theme made with createTheme, and phosphor themes.', Component: ThemeSection },
  { label: 'Retro', icon: '▚', group: 'Style', description: 'Typewriter, cursors, a marquee, the boot sequence and Bit, the mascot.', Component: Retro },
];

interface AppProps {
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  index: number;
  setIndex: (index: number) => void;
  replayBoot: () => void;
}

function App({ themeId, setThemeId, index, setIndex, replayBoot }: AppProps): ReactNode {
  const { exit } = useApp();
  const { columns, rows } = useTerminalSize();
  const focus = useFocusManager();
  const [modalOpen, setModalOpen] = useState(false);
  const [bitEvent, setBitEvent] = useState<BitEvent | null>(null);
  const react = useCallback((mood: MascotMood, line: string) => {
    setBitEvent((e) => ({ id: (e?.id ?? 0) + 1, mood, line }));
  }, []);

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
      else if (/^[0-9]$/.test(e.key)) {
        // 1-9 then 0 for the tenth section, like a keyboard's number row.
        const i = (Number(e.key) + 9) % 10;
        if (i < SECTIONS.length) go(i);
      }
    },
    { isActive: !modalOpen },
  );

  const state = useMemo<GalleryState>(
    () => ({ themeId, setThemeId, narrow, contentWidth, modalOpen, setModalOpen, react, replayBoot }),
    [themeId, setThemeId, narrow, contentWidth, modalOpen, react, replayBoot],
  );
  const section = SECTIONS[index] ?? SECTIONS[0];
  if (section === undefined) return null;
  const { Component } = section;

  return (
    <GalleryContext.Provider value={state}>
      <Box flexDirection="column" width="100%" height="100%" bg="bg" color="text">
        <Header
          size={headerSize}
          themeId={themeId}
          onThemeChange={setThemeId}
          showThemeSwitch={columns >= 170}
          {...(headerSize === 'line' ? { status: SECTION_LINES[section.label] } : {})}
          bit={
            headerSize !== 'line' && columns >= 90 ? (
              <GalleryBit section={section.label} themeId={themeId} event={bitEvent} showBubble={columns >= 110} />
            ) : null
          }
        />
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
              <SectionTitle label={section.label} />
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

/** The power-on log, full screen. Any key or click skips it; reduced motion skips it entirely. */
function Boot({ onDone }: { onDone: () => void }): ReactNode {
  return (
    <Box flexDirection="column" width="100%" height="100%" bg="bg" color="text" paddingX={3} paddingY={1}>
      <BootSequence
        title="Y-TUI SYSTEM v0.1.0"
        subtitle="COMPONENT GALLERY"
        lines={BOOT_LINES}
        {...BOOT_TIMING}
        onDone={onDone}
      />
      <Box position="absolute" bottom={1} right={3}>
        <Text color="textGhost">ANY KEY TO SKIP</Text>
      </Box>
    </Box>
  );
}

/**
 * The Y-TUI component gallery: every component, live. `npm run example -- gallery`.
 * It boots like an old workstation (any key skips; reduced motion skips it). ↑↓ or click the
 * sidebar, 1-9 and 0 jump to a section, Tab moves into a section, Esc returns to the sidebar,
 * t cycles Dark / Light / Dusk (a createTheme custom theme) / Amber / Green (phosphor), q quits.
 */
export default function Gallery(): ReactNode {
  const outer = useTheme();
  const [themeId, setThemeId] = useState<ThemeId>(outer.mode === 'light' ? 'light' : 'dark');
  const [index, setIndex] = useState(0);
  const [booted, setBooted] = useState(false);
  const [bootRun, setBootRun] = useState(0);
  const replayBoot = useCallback(() => {
    setBooted(false);
    setBootRun((n) => n + 1);
  }, []);
  return (
    <ThemeProvider theme={THEMES[themeId]}>
      <ToastProvider>
        {booted ? (
          <App themeId={themeId} setThemeId={setThemeId} index={index} setIndex={setIndex} replayBoot={replayBoot} />
        ) : (
          <Boot
            key={bootRun}
            onDone={() => {
              setBooted(true);
            }}
          />
        )}
      </ToastProvider>
    </ThemeProvider>
  );
}

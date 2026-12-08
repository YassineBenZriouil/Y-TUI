import { createContext, useContext } from 'react';
import type { MascotMood } from '../../src/index.js';
import type { ThemeId } from './themes.js';

export interface GalleryState {
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  /** Main pane is narrow (under ~70 columns of content). */
  narrow: boolean;
  /** Columns available to a section's content. */
  contentWidth: number;
  /** The overlays demo dialog; global hotkeys pause while it is open. */
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  /** Make Bit react for a moment (happy on success, sad on errors) and say `line`. */
  react: (mood: MascotMood, line: string) => void;
  /** Play the gallery's boot sequence again (any key skips it). */
  replayBoot: () => void;
}

export const GalleryContext = createContext<GalleryState | null>(null);

export function useGallery(): GalleryState {
  const ctx = useContext(GalleryContext);
  if (ctx === null) throw new Error('useGallery must be used inside the gallery');
  return ctx;
}

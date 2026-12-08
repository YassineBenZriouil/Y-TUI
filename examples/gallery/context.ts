import { createContext, useContext } from 'react';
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
}

export const GalleryContext = createContext<GalleryState | null>(null);

export function useGallery(): GalleryState {
  const ctx = useContext(GalleryContext);
  if (ctx === null) throw new Error('useGallery must be used inside the gallery');
  return ctx;
}

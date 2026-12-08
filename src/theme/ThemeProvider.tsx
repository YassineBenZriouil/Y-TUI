import { createContext, useContext, type ReactNode } from 'react';
import { ybzDark, type Theme } from './theme.js';

export const ThemeContext = createContext<Theme>(ybzDark);

export interface ThemeProviderProps {
  theme: Theme;
  children?: ReactNode;
}

/** Provide a theme to a subtree. Nest providers to theme parts of the UI differently. */
export function ThemeProvider({ theme, children }: ThemeProviderProps): ReactNode {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The nearest theme (defaults to `ybzDark`). */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

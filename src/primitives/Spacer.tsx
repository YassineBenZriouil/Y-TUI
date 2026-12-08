import type { ReactNode } from 'react';
import { Box } from './Box.js';

/** Flexible empty space that pushes siblings apart along the main axis. */
export function Spacer(): ReactNode {
  return <Box flexGrow={1} flexShrink={1} />;
}

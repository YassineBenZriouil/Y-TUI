import { useState, type ReactNode } from 'react';
import { Box, Portal, Spacer, Text, useApp, useFocus, useHover, useInput } from '../src/index.js';

function Button({ label, onPress, primary = false, autoFocus = false }: { label: string; onPress: () => void; primary?: boolean; autoFocus?: boolean }): ReactNode {
  const { isFocused, focusProps } = useFocus({ autoFocus });
  const [hovered, hoverProps] = useHover();
  const bg = primary ? 'primary' : hovered ? 'hover' : undefined;
  const color = primary ? 'primaryText' : hovered || isFocused ? 'text' : 'textMuted';
  return (
    <Box
      {...focusProps}
      {...hoverProps}
      onClick={onPress}
      borderStyle="rounded"
      borderColor={isFocused ? 'focusRing' : primary ? 'primary' : 'borderInput'}
      bg={bg}
      color={color}
      paddingX={2}
    >
      <Text bold={primary}>{label}</Text>
    </Box>
  );
}

function Dialog({ onClose }: { onClose: () => void }): ReactNode {
  useInput((e) => {
    if (e.key === 'escape') {
      e.stopPropagation();
      onClose();
    }
  });
  return (
    <Portal>
      <Box width="100%" height="100%" bg="scrim" justifyContent="center" alignItems="center" onClick={onClose}>
        <Box trapFocus flexDirection="column" gap={1} bg="elevated" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={3} paddingY={1} width={40} onClick={(e) => { e.stopPropagation(); }}>
          <Text bold>Hello from a portal</Text>
          <Text color="textMuted">Tab stays inside this dialog. Esc or click outside closes it.</Text>
          <Box justifyContent="flex-end">
            <Button label="Close" primary autoFocus onPress={onClose} />
          </Box>
        </Box>
      </Box>
    </Portal>
  );
}

/** A tiny Y-TUI app: a card, two buttons, a counter and a modal. */
export default function Hello(): ReactNode {
  const { exit } = useApp();
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  useInput((e) => {
    if (e.key === 'q' && !open) exit();
  });
  return (
    <Box flexDirection="column" padding={2} gap={1}>
      <Text bold>Y-TUI</Text>
      <Box flexDirection="column" bg="card" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={2} paddingY={1} gap={1} width={56}>
        <Box>
          <Text color="textTertiary">CLICKS</Text>
          <Spacer />
          <Text bold>{count}</Text>
        </Box>
        <Text color="textSecondary">Click the buttons, or Tab to them and press Enter. Hover with the mouse.</Text>
        <Box gap={2}>
          <Button label="Count" primary autoFocus onPress={() => { setCount((c) => c + 1); }} />
          <Button label="Open dialog" onPress={() => { setOpen(true); }} />
        </Box>
      </Box>
      <Text color="textGhost">q quits · Ctrl+C quits</Text>
      {open ? <Dialog onClose={() => { setOpen(false); }} /> : null}
    </Box>
  );
}

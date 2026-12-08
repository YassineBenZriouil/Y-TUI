import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  Modal,
  Select,
  Spacer,
  Text,
  TextInput,
  ToastProvider,
  Tooltip,
  useApp,
  useInput,
  useToast,
} from '../src/index.js';

function Workspace(): ReactNode {
  const { exit } = useApp();
  const toast = useToast();
  const [dialog, setDialog] = useState<'none' | 'rename' | 'delete'>('none');
  const [name, setName] = useState('Quarterly report');
  const [draft, setDraft] = useState(name);
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const openRename = (): void => {
    setDraft(name);
    setNameError(undefined);
    setDialog('rename');
  };
  const save = (): void => {
    if (draft.trim() === '') {
      setNameError('Enter a name.');
      return;
    }
    setName(draft.trim());
    setDialog('none');
    toast.success(`Renamed to ${draft.trim()}`);
  };

  // While a dialog is open its focus trap keeps these shortcuts quiet.
  useInput((e) => {
    if (e.key === 'q') exit();
    if (e.key === 'r') openRename();
    if (e.key === 'd') setDialog('delete');
    if (e.key === 's') toast.success('Saved invoices.xlsx');
    if (e.key === 'e') toast.error("Couldn't read the folder: permission denied.");
    if (e.key === 'u') toast.show({ message: 'Moved 4 documents to Archive', action: { label: 'Undo', onClick: () => toast.show('Restored 4 documents') } });
  });

  return (
    <Box flexDirection="column" paddingX={2} paddingY={1} gap={1} flexGrow={1}>
      <Box alignItems="center">
        <Text bold color="text">
          Y-TUI
        </Text>
        <Text color="textMuted"> · overlays</Text>
        <Spacer />
        <Text color="textGhost">r rename · d delete · s/e/u toasts · q quits</Text>
      </Box>
      <Card title={name} subtitle="12 pages · edited 3 minutes ago" headerRight={<Text color="textMuted">Draft</Text>} width={64}>
        <Text color="textSecondary">Dialogs trap focus and close with Esc or a click on the scrim. Toasts stack at the bottom; hover one to keep it. Focus or hover a button to see its tooltip.</Text>
        <Box gap={2} marginTop={3}>
          <Tooltip content="Rename (R)">
            <Button variant="primary" autoFocus onClick={openRename}>
              Rename…
            </Button>
          </Tooltip>
          <Tooltip content="Show a toast (S)">
            <Button onClick={() => toast.success('Saved invoices.xlsx')}>Save</Button>
          </Tooltip>
          <Tooltip content="Delete permanently (D)" placement="bottom">
            <Button variant="danger" onClick={() => { setDialog('delete'); }}>
              Delete…
            </Button>
          </Tooltip>
        </Box>
      </Card>

      <Modal
        open={dialog === 'rename'}
        title="Rename document"
        description="Names show in the sidebar and in shared links."
        onClose={() => { setDialog('none'); }}
        actions={
          <>
            <Button variant="ghost" onClick={() => { setDialog('none'); }}>Cancel</Button>
            <Button variant="primary" onClick={save}>Save</Button>
          </>
        }
      >
        <Box flexDirection="column" gap={1}>
          <TextInput
            label="Name"
            value={draft}
            onChange={(v) => { setDraft(v); setNameError(undefined); }}
            onSubmit={save}
            error={nameError}
          />
          <Select label="Folder" options={['Inbox', 'Projects', 'Archive', 'Shared with me']} defaultValue="Projects" />
        </Box>
      </Modal>

      <Modal
        open={dialog === 'delete'}
        size="sm"
        title="Delete document?"
        onClose={() => { setDialog('none'); }}
        actions={
          <>
            <Button variant="ghost" autoFocus onClick={() => { setDialog('none'); }}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                setDialog('none');
                toast.error(`Deleted ${name}`, { duration: 4000 });
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <Text color="textSecondary">This can't be undone. Make a copy first if unsure.</Text>
      </Modal>
    </Box>
  );
}

/** Modal, toasts and tooltips, driven from the keyboard or the mouse. */
export default function Overlays(): ReactNode {
  return (
    <ToastProvider voice="system" typed>
      <Workspace />
    </ToastProvider>
  );
}

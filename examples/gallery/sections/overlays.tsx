import { useState, type ReactNode } from 'react';
import { Box, Button, Kbd, Modal, Select, Text, TextInput, Tooltip, useInput, useToast } from '../../../src/index.js';
import { useGallery } from '../context.js';
import { Panel, PanelGrid } from '../parts.js';

export function Overlays(): ReactNode {
  const { modalOpen, setModalOpen, react } = useGallery();
  const toast = useToast();
  const [name, setName] = useState('Quarterly report');
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string | undefined>(undefined);

  const open = (): void => {
    setDraft(name);
    setError(undefined);
    setModalOpen(true);
  };
  const save = (): void => {
    if (draft.trim() === '') {
      setError('Enter a name.');
      return;
    }
    setName(draft.trim());
    setModalOpen(false);
    toast.success(`Renamed to ${draft.trim()}`);
    react('happy', 'OK. RENAMED.');
  };
  const saved = (): void => {
    toast.success('Saved invoices.xlsx');
    react('happy', 'OK. 1 FILE SAVED.');
  };
  const failed = (): void => {
    toast.error("Couldn't read the folder: permission denied.");
    react('sad', 'ERR 13: ACCESS DENIED');
  };
  const undo = (): void => {
    toast.show({ message: 'Moved 4 documents to Archive', action: { label: 'Undo', onClick: () => toast.show('Restored 4 documents') } });
    react('happy', 'OK. 4 DOCS ARCHIVED.');
  };

  useInput(
    (e) => {
      const actions: Record<string, () => void> = { m: open, s: saved, e: failed, u: undo };
      const run = actions[e.key];
      if (run === undefined || e.ctrl || e.meta) return;
      run();
      e.stopPropagation();
    },
    { isActive: !modalOpen },
  );

  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <PanelGrid minItemWidth={38}>
        <Panel title="Modal" note="m">
          <Text color="textSecondary">Dialogs trap focus and close with Esc or a click on the scrim.</Text>
          <Box columnGap={2} alignItems="center">
            <Button variant="primary" onClick={open}>
              Rename…
            </Button>
            <Text color="textMuted" wrap="truncate">
              {name}
            </Text>
          </Box>
        </Panel>
        <Panel title="Toasts" note="s · e · u">
          <Text color="textSecondary">Toasts stack at the bottom. Hover one to keep it.</Text>
          <Box columnGap={2} flexWrap="wrap">
            <Button onClick={saved}>Success</Button>
            <Button onClick={failed}>Error</Button>
            <Button onClick={undo}>With undo</Button>
          </Box>
        </Panel>
      </PanelGrid>
      <Panel title="Tooltips" note="hover or focus a button">
        <Box columnGap={2} flexWrap="wrap" marginTop={2}>
          <Tooltip content="Rename (M)">
            <Button onClick={open}>Top</Button>
          </Tooltip>
          <Tooltip content="Shown below" placement="bottom">
            <Button>Bottom</Button>
          </Tooltip>
          <Tooltip content="On the right" placement="right">
            <Button>Right</Button>
          </Tooltip>
          <Box flexGrow={1} />
          <Tooltip content="Pinned open with open={true}" placement="left" open={!modalOpen}>
            <Button variant="ghost">Pinned</Button>
          </Tooltip>
        </Box>
        <Box columnGap={1} marginTop={1}>
          <Kbd>m</Kbd>
          <Text color="textMuted">modal</Text>
          <Kbd>s</Kbd>
          <Text color="textMuted">success</Text>
          <Kbd>e</Kbd>
          <Text color="textMuted">error</Text>
          <Kbd>u</Kbd>
          <Text color="textMuted">undo toast</Text>
        </Box>
      </Panel>

      <Modal
        open={modalOpen}
        title="Rename document"
        description="Names show in the sidebar and in shared links."
        onClose={() => {
          setModalOpen(false);
        }}
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setModalOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={save}>
              Save
            </Button>
          </>
        }
      >
        <Box flexDirection="column" gap={1}>
          <TextInput
            label="Name"
            value={draft}
            onChange={(v) => {
              setDraft(v);
              setError(undefined);
            }}
            onSubmit={save}
            error={error}
          />
          <Select label="Folder" options={['Inbox', 'Projects', 'Archive', 'Shared with me']} defaultValue="Projects" />
        </Box>
      </Modal>
    </Box>
  );
}

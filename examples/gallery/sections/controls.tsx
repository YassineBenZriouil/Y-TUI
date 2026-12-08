import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Checkbox,
  RadioGroup,
  SegmentedControl,
  Select,
  Switch,
  Tabs,
  Text,
  TextArea,
  TextInput,
} from '../../../src/index.js';
import { Group, Panel, PanelGrid } from '../parts.js';

function Buttons(): ReactNode {
  const [saved, setSaved] = useState(0);
  return (
    <Panel title="Buttons" note={saved > 0 ? `saved ${saved}×` : undefined}>
      <Box columnGap={2} flexWrap="wrap">
        <Button
          variant="primary"
          icon="+"
          onClick={() => {
            setSaved((s) => s + 1);
          }}
        >
          Save
        </Button>
        <Button>Export…</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">Delete</Button>
      </Box>
      <Box columnGap={2} alignItems="center" flexWrap="wrap">
        <Button size="sm" variant="primary">
          Small
        </Button>
        <Button size="sm" loading>
          Syncing
        </Button>
        <Button size="sm" disabled>
          Disabled
        </Button>
      </Box>
      <Box>
        <Button fullWidth icon="↓" onClick={() => undefined}>
          Full width
        </Button>
      </Box>
    </Panel>
  );
}

function Fields(): ReactNode {
  const [email, setEmail] = useState('ada@');
  const emailError = email.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Enter a full address, like ada@example.com.' : undefined;
  return (
    <Panel title="Text fields">
      <Box columnGap={2}>
        <TextInput label="Name" defaultValue="Ada Lovelace" placeholder="e.g. Ada Lovelace" flexGrow={1} width="auto" />
        <Select label="Region" options={['Europe', 'Asia', 'Americas', 'Africa', 'Oceania']} defaultValue="Europe" flexGrow={1} width="auto" />
      </Box>
      <TextInput label="Email" value={email} onChange={setEmail} placeholder="e.g. ada@example.com" error={emailError} />
      <TextInput label="Password" password defaultValue="hunter22" hint="At least 8 characters." />
    </Panel>
  );
}

function Choices(): ReactNode {
  return (
    <Panel title="Choices">
      <Group label="CHECKBOX">
        <Checkbox label="Email me a receipt" defaultChecked />
        <Checkbox label="Product news" description="Once a month, no spam." />
      </Group>
      <Group label="SWITCH">
        <Switch label="Notifications" defaultChecked />
        <Switch label="Sounds" />
      </Group>
      <RadioGroup label="Plan" direction="row" options={['Free', 'Pro', { value: 'Team', disabled: true }]} defaultValue="Pro" />
      <Box alignItems="center" columnGap={2}>
        <Text color="textMuted">View</Text>
        <SegmentedControl options={['List', 'Grid', 'Board']} defaultValue="Grid" />
      </Box>
    </Panel>
  );
}

function TabsDemo(): ReactNode {
  return (
    <Panel title="Tabs" note="←/→ when focused">
      <Tabs
        items={[
          { value: 'notes', label: 'Notes', content: <TextArea rows={3} defaultValue="Enter adds a line. Ctrl+S submits." maxLength={120} showCount /> },
          { value: 'activity', label: 'Activity', badge: 3, content: <Text color="textSecondary">3 new comments since yesterday.</Text> },
          { value: 'files', label: 'Files', content: <Text color="textSecondary">invoice-2041.pdf · lease.pdf · notes.md</Text> },
        ]}
      />
    </Panel>
  );
}

export function Controls(): ReactNode {
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <PanelGrid minItemWidth={38}>
        <Buttons />
        <Fields />
      </PanelGrid>
      <PanelGrid minItemWidth={38}>
        <Choices />
        <TabsDemo />
      </PanelGrid>
    </Box>
  );
}

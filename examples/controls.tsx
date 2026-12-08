import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  RadioGroup,
  SegmentedControl,
  Select,
  Spacer,
  Switch,
  Tabs,
  Text,
  TextArea,
  TextInput,
  useApp,
  useInput,
} from '../src/index.js';

function Stat({ label, value, note }: { label: string; value: string; note: string }): ReactNode {
  return (
    <Card eyebrow={label} flexGrow={1} flexBasis={0} gap={0} paddingY={0} onClick={() => undefined}>
      <Text bold color="text">
        {value}
      </Text>
      <Text color="textMuted" wrap="truncate">
        {note}
      </Text>
    </Card>
  );
}

function Overview({ saves }: { saves: number }): ReactNode {
  return (
    <Box flexDirection="column" gap={1}>
      <Box gap={2}>
        <Stat label="Revenue" value="$48,210" note="+12% vs last month" />
        <Stat label="Active users" value="3,904" note="+201 this week" />
        <Stat label="Saves" value={String(saves)} note="Save on Account" />
      </Box>
      <Box gap={2} flexWrap="wrap">
        <Button variant="primary" icon="+">New file</Button>
        <Button>Export…</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">Delete all</Button>
      </Box>
      <Box gap={2} alignItems="center">
        <Button loading size="sm">Syncing</Button>
        <Button size="sm" variant="primary">Small</Button>
        <Button size="sm">Secondary</Button>
        <Button size="sm" variant="ghost">Ghost</Button>
        <Button size="sm" disabled>Disabled</Button>
      </Box>
    </Box>
  );
}

function Account({ onSave }: { onSave: () => void }): ReactNode {
  const [name, setName] = useState('Ada Lovelace');
  const [email, setEmail] = useState('ada@');
  const emailError = email.includes('@') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Enter a full address, like ada@example.com.' : undefined;
  return (
    <Card paddingY={0}>
      <Box gap={2}>
        <TextInput label="Name" value={name} onChange={setName} placeholder="e.g. Ada Lovelace" flexGrow={1} width="auto" />
        <Select label="Region" options={['Europe', 'Asia', 'Americas', 'Africa', 'Oceania']} defaultValue="Europe" flexGrow={1} width="auto" />
      </Box>
      <Box marginTop={1}>
        <TextInput label="Email" value={email} onChange={setEmail} onSubmit={onSave} placeholder="e.g. ada@example.com" error={emailError} />
      </Box>
      <Box gap={2} justifyContent="flex-end" marginTop={1}>
        <Button variant="ghost" onClick={() => { setName(''); setEmail(''); }}>Reset</Button>
        <Button variant="primary" onClick={onSave}>Save</Button>
      </Box>
    </Card>
  );
}

function Profile(): ReactNode {
  return (
    <Box flexDirection="column" gap={1}>
      <TextArea label="Bio" rows={4} defaultValue="Wrote the first program. Likes engines, poetry and numbers. Enter adds a line, Ctrl+S submits." maxLength={160} showCount />
      <Checkbox label="Show email on profile" defaultChecked />
      <Checkbox label="Product news" description="Once a month, no spam." />
    </Box>
  );
}

function Preferences(): ReactNode {
  return (
    <Card paddingY={0} gap={0}>
      <Box flexDirection="column" gap={1}>
        <Box alignItems="center">
          <Text color="textMuted">APPEARANCE</Text>
          <Spacer />
          <SegmentedControl options={['Dark', 'Light', 'Auto']} />
        </Box>
        <Switch label="Notifications" labelPosition="left" defaultChecked />
        <Switch label="Sounds" labelPosition="left" />
        <RadioGroup label="Plan" direction="row" options={['Free', 'Pro', { value: 'Team', disabled: true }]} defaultValue="Pro" />
      </Box>
    </Card>
  );
}

/**
 * Cards, buttons, fields and choice controls, on four tabs (fits 80x24).
 * Left/Right switch tabs, Tab moves into a panel, Enter/Space act, the mouse works everywhere. q quits.
 */
export default function Controls(): ReactNode {
  const { exit } = useApp();
  const [saves, setSaves] = useState(0);
  useInput((e) => {
    if (e.key === 'q') exit();
  });
  return (
    <Box flexDirection="column" paddingX={2} paddingY={1} gap={1}>
      <Box alignItems="center">
        <Text bold color="text">
          Y-TUI
        </Text>
        <Text color="textMuted"> · controls</Text>
        <Spacer />
        <Text color="textGhost">←/→ tabs · Tab moves · q quits</Text>
      </Box>
      <Tabs
        autoFocus
        items={[
          { value: 'overview', label: 'Overview', content: <Overview saves={saves} /> },
          { value: 'account', label: 'Account', content: <Account onSave={() => { setSaves((s) => s + 1); }} /> },
          { value: 'profile', label: 'Profile', content: <Profile /> },
          { value: 'prefs', label: 'Preferences', content: <Preferences /> },
        ]}
      />
    </Box>
  );
}

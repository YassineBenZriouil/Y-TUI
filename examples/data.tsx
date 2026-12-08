import { useState, type ReactNode } from 'react';
import {
  BarChart,
  Box,
  KeyValue,
  LineChart,
  List,
  Sparkline,
  Stat,
  Table,
  Text,
  useApp,
  useInput,
  type TableColumn,
} from '../src/index.js';

interface Job {
  id: number;
  name: string;
  status: string;
  pages: number;
  duration: number;
}

const jobs: Job[] = [
  { id: 1, name: 'invoice-2041.pdf', status: 'Done', pages: 2, duration: 0.8 },
  { id: 2, name: 'lease-agreement.pdf', status: 'Running', pages: 14, duration: 6.2 },
  { id: 3, name: 'receipt-scan.png', status: 'Done', pages: 1, duration: 0.4 },
  { id: 4, name: 'handwritten-notes.jpg', status: 'Needs review', pages: 3, duration: 3.1 },
  { id: 5, name: 'annual-report-2026.pdf', status: 'Queued', pages: 86, duration: 0 },
  { id: 6, name: 'tax-form-w9.pdf', status: 'Failed', pages: 4, duration: 1.7 },
  { id: 7, name: 'contract-draft-v3.docx', status: 'Done', pages: 9, duration: 2.4 },
  { id: 8, name: 'menu-photo.heic', status: 'Done', pages: 1, duration: 0.6 },
  { id: 9, name: 'bank-statement-nov.pdf', status: 'Queued', pages: 6, duration: 0 },
];

const columns: TableColumn<Job>[] = [
  { key: 'name', header: 'File', flex: 3, sortable: true, color: 'text' },
  { key: 'status', header: 'Status', width: 13, sortable: true, render: (v) => <Text color={v === 'Failed' ? 'dangerText' : v === 'Queued' ? 'textMuted' : undefined}>{String(v)}</Text> },
  { key: 'pages', header: 'Pages', width: 6, sortable: true },
  { key: 'duration', header: 'Time (s)', width: 9, sortable: true, format: (v) => (v === 0 ? '–' : (v as number).toFixed(1)) },
];

const requests = [42, 48, 45, 52, 61, 58, 66, 72, 69, 75, 81, 78, 86, 92, 88, 95, 101, 97, 104, 112];
const errors = [12, 10, 14, 9, 11, 8, 10, 7, 9, 6, 8, 7, 5, 6, 4, 5, 6, 4, 3, 4];
const latency = [30, 34, 29, 41, 38, 33, 36, 44, 39, 35, 31, 37, 42, 36, 33, 30, 35, 32, 29, 28];
const regions = Array.from({ length: 400 }, (_, i) => `Node ${String(i + 1).padStart(3, '0')} · ${['eu-west', 'us-east', 'ap-south', 'sa-east'][i % 4] ?? ''}`);

function Card({ title, children, flexGrow }: { title?: string; children: ReactNode; flexGrow?: number }): ReactNode {
  return (
    <Box flexDirection="column" bg="card" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={2} flexGrow={flexGrow ?? 0} flexShrink={1} overflow="hidden">
      {title !== undefined ? (
        <Text color="textMuted" bold>
          {title.toUpperCase()}
        </Text>
      ) : null}
      {children}
    </Box>
  );
}

/** Data display: stats, charts, a sortable table and a 400-row virtualised list. */
export default function DataExample(): ReactNode {
  const { exit } = useApp();
  const [picked, setPicked] = useState('Node 001');
  useInput((e) => {
    if (e.key === 'q') exit();
  });
  return (
    <Box flexDirection="column" paddingX={2} paddingY={1} rowGap={1} height="100%">
      <Box columnGap={2} flexShrink={0}>
        <Card>
          <Stat label="Requests / min" value={112} delta={8} deltaLabel="vs last hour" trend={requests} />
        </Card>
        <Card>
          <Stat label="Error rate" value="0.4%" delta={-0.2} deltaLabel="vs last hour" trend={errors} />
        </Card>
        <Card>
          <Stat label="p95 latency" value={28} unit="ms" delta="■ flat" deltaLabel="vs last hour" trend={latency} />
        </Card>
        <Card flexGrow={1}>
          <KeyValue
            items={[
              { label: 'Region', value: 'eu-west-3' },
              { label: 'Uptime', value: '41 d 7 h' },
              { label: 'Build', value: 'a014145' },
              { label: 'Queue depth', value: <Sparkline data={[3, 5, 2, 8, 6, 9, 4, 7, 5, 3, 6, 8]} />, highlight: true },
            ]}
          />
        </Card>
      </Box>
      <Box columnGap={2} flexShrink={0}>
        <Card title="Traffic, last 20 min">
          <LineChart
            width={44}
            height={8}
            series={[
              { name: 'Requests', data: requests },
              { name: 'Latency', data: latency },
              { name: 'Errors', data: errors },
            ]}
            zero
            xLabels={['-20m', '-15m', '-10m', '-5m', 'now']}
          />
        </Card>
        <Card title="Pages by type" flexGrow={1}>
          <Box height={1} />
          <BarChart compact
            barLength={22}
            data={[
              { label: 'PDF', value: 1240 },
              { label: 'Images', value: 865 },
              { label: 'Word', value: 412 },
              { label: 'Scans', value: 288.5 },
              { label: 'Other', value: 57 },
            ]}
          />
          <Box height={1} />
          <BarChart orientation="vertical" height={3} barWidth={3} data={[3, 5, 8, 6, 9, 7, 4].map((v, i) => ({ label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] ?? '', value: v }))} showValues={false} />
        </Card>
      </Box>
      <Box columnGap={2} flexGrow={1} flexShrink={1} minHeight={6}>
        <Card title="Jobs" flexGrow={2}>
          <Table columns={columns} data={jobs} getRowKey={(j) => j.id} defaultSort={{ key: 'pages', direction: 'desc' }} autoFocus />
        </Card>
        <Card title={picked} flexGrow={1}>
          <List items={regions} onSelect={(r) => { setPicked(r.split(' · ')[0] ?? r); }} selectionMode="single" />
        </Card>
      </Box>
      <Text color="textGhost">Tab switches · ↑↓ rows · ←→ column, s sorts · click headers · wheel scrolls · q quits</Text>
    </Box>
  );
}

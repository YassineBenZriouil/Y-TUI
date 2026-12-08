import { useState, type ReactNode } from 'react';
import { BarChart, Box, KeyValue, LineChart, List, Sparkline, Stat, Table, Text, type TableColumn } from '../../../src/index.js';
import { useGallery } from '../context.js';
import { Panel, PanelGrid } from '../parts.js';

interface Job {
  id: number;
  name: string;
  status: string;
  pages: number;
  duration: number;
}

const JOBS: Job[] = [
  { id: 1, name: 'invoice-2041.pdf', status: 'Done', pages: 2, duration: 0.8 },
  { id: 2, name: 'lease-agreement.pdf', status: 'Running', pages: 14, duration: 6.2 },
  { id: 3, name: 'receipt-scan.png', status: 'Done', pages: 1, duration: 0.4 },
  { id: 4, name: 'handwritten-notes.jpg', status: 'Needs review', pages: 3, duration: 3.1 },
  { id: 5, name: 'annual-report-2026.pdf', status: 'Queued', pages: 86, duration: 0 },
  { id: 6, name: 'tax-form-w9.pdf', status: 'Failed', pages: 4, duration: 1.7 },
  { id: 7, name: 'contract-draft-v3.docx', status: 'Done', pages: 9, duration: 2.4 },
  { id: 8, name: 'bank-statement-nov.pdf', status: 'Queued', pages: 6, duration: 0 },
];

const COLUMNS: TableColumn<Job>[] = [
  { key: 'name', header: 'File', flex: 3, sortable: true, color: 'text' },
  {
    key: 'status',
    header: 'Status',
    width: 13,
    sortable: true,
    render: (v) => <Text color={v === 'Failed' ? 'dangerText' : v === 'Queued' ? 'textMuted' : undefined}>{String(v)}</Text>,
  },
  { key: 'pages', header: 'Pages', width: 6, sortable: true },
  { key: 'duration', header: 'Time', width: 6, sortable: true, format: (v) => (v === 0 ? '–' : `${(v as number).toFixed(1)}s`) },
];

const REQUESTS = [42, 48, 45, 52, 61, 58, 66, 72, 69, 75, 81, 78, 86, 92, 88, 95, 101, 97, 104, 112];
const LATENCY = [30, 34, 29, 41, 38, 33, 36, 44, 39, 35, 31, 37, 42, 36, 33, 30, 35, 32, 29, 28];
const ERRORS = [12, 10, 14, 9, 11, 8, 10, 7, 9, 6, 8, 7, 5, 6, 4, 5, 6, 4, 3, 4];
const NODES = Array.from({ length: 200 }, (_, i) => `Node ${String(i + 1).padStart(3, '0')} · ${['eu-west', 'us-east', 'ap-south', 'sa-east'][i % 4] ?? ''}`);

export function Data(): ReactNode {
  const { contentWidth } = useGallery();
  // Two panels per row from 81 columns of content, one below; 4 cells of card chrome each.
  const panelInner = (contentWidth >= 81 ? Math.floor((contentWidth - 1) / 2) : contentWidth) - 6;
  const [picked, setPicked] = useState('Node 001');
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <PanelGrid minItemWidth={22}>
        <Panel title="Requests">
          <Stat label="per minute" value={112} delta={8} deltaLabel="vs last hour" trend={REQUESTS} />
        </Panel>
        <Panel title="Latency">
          <Stat label="p95" value={28} unit="ms" delta="■ flat" deltaLabel="vs last hour" trend={LATENCY} />
        </Panel>
        <Panel title="Cluster">
          <KeyValue
            items={[
              { label: 'Region', value: 'eu-west-3' },
              { label: 'Uptime', value: '41 d' },
              { label: 'Build', value: 'a014145' },
              { label: 'Queue', value: <Sparkline data={[3, 5, 2, 8, 6, 9, 4, 7, 5, 3]} />, highlight: true },
            ]}
          />
        </Panel>
      </PanelGrid>
      <PanelGrid minItemWidth={40}>
        <Panel title="Traffic, last 20 min">
          <LineChart
            width={Math.max(16, panelInner - 16)}
            height={8}
            series={[
              { name: 'Requests', data: REQUESTS },
              { name: 'Latency', data: LATENCY },
              { name: 'Errors', data: ERRORS },
            ]}
            zero
            xLabels={['-20m', '-15m', '-10m', '-5m', 'now']}
          />
        </Panel>
        <Panel title="Pages by type" note="hover a bar">
          <BarChart
            barLength={Math.max(8, panelInner - 16)}
            data={[
              { label: 'PDF', value: 1240 },
              { label: 'Images', value: 865 },
              { label: 'Word', value: 412 },
              { label: 'Scans', value: 288.5 },
              { label: 'Other', value: 57 },
            ]}
          />
          <BarChart
            orientation="vertical"
            height={3}
            barWidth={3}
            showValues={false}
            data={[3, 5, 8, 6, 9, 7, 4].map((v, i) => ({ label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] ?? '', value: v }))}
          />
        </Panel>
      </PanelGrid>
      <PanelGrid minItemWidth={60}>
        <Panel title="Jobs" note="↑↓ · s sorts · click headers">
          <Table columns={COLUMNS} data={JOBS} getRowKey={(j) => j.id} height={7} defaultSort={{ key: 'pages', direction: 'desc' }} />
        </Panel>
        <Panel title={`List · ${picked}`} note="200 rows">
          <List
            items={NODES}
            height={7}
            selectionMode="single"
            onSelect={(r) => {
              setPicked(r.split(' · ')[0] ?? r);
            }}
          />
        </Panel>
      </PanelGrid>
    </Box>
  );
}

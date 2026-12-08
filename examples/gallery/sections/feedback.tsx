import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Callout,
  EmptyState,
  ProgressBar,
  Skeleton,
  Spinner,
  Tag,
  Text,
  type SpinnerVariant,
} from '../../../src/index.js';
import { Panel, PanelGrid } from '../parts.js';

const SPINNERS: SpinnerVariant[] = ['dots', 'line', 'arc', 'circle', 'bounce', 'blocks', 'bar', 'pulse'];
const TAGS = ['typescript', 'terminal', 'react', 'ybz'];

export function Feedback(): ReactNode {
  const [pages, setPages] = useState(37);
  const [tags, setTags] = useState(TAGS);
  const [showAlert, setShowAlert] = useState(true);
  useEffect(() => {
    const t = setInterval(() => {
      setPages((p) => (p >= 120 ? 0 : p + 1));
    }, 120);
    return () => {
      clearInterval(t);
    };
  }, []);
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <PanelGrid minItemWidth={38}>
        <Panel title="Progress">
          <ProgressBar label="Recognising page 2" value={pages} max={120} showValue="fraction" />
          <ProgressBar value={67.3} />
          <ProgressBar label="Done" value={100} variant="done" />
          <ProgressBar label="Upload failed at 41%" value={41} variant="danger" valueText="Failed" />
          <ProgressBar label="Loading rates…" indeterminate />
        </Panel>
        <Panel title="Spinners" gap={0}>
          <Box flexWrap="wrap" columnGap={2}>
            {SPINNERS.map((v) => (
              <Box key={v} width={12} flexShrink={0}>
                <Spinner variant={v} label={v} />
              </Box>
            ))}
          </Box>
          <Box marginTop={1}>
            <Spinner label="Syncing 4 of 12 files…" />
          </Box>
        </Panel>
      </PanelGrid>
      <PanelGrid minItemWidth={38}>
        <Panel title="Badges and tags" note="⌫ removes">
          <Box columnGap={1} flexWrap="wrap">
            <Badge>91% confidence</Badge>
            <Badge variant="solid">New</Badge>
            <Badge variant="strong">Needs review</Badge>
            <Badge variant="muted">Queued</Badge>
            <Badge variant="muted">PDF · 1 p</Badge>
            <Badge variant="danger" icon="✕">
              Failed
            </Badge>
          </Box>
          <Box columnGap={1} flexWrap="wrap">
            {tags.map((t) => (
              <Tag
                key={t}
                onRemove={() => {
                  setTags((all) => all.filter((x) => x !== t));
                }}
              >
                {t}
              </Tag>
            ))}
            {tags.length === 0 ? (
              <Button
                size="sm"
                onClick={() => {
                  setTags(TAGS);
                }}
              >
                Restore tags
              </Button>
            ) : null}
          </Box>
        </Panel>
        <Panel title="Loading and empty">
          <Box columnGap={2}>
            <Skeleton width={8} height={3} />
            <Box flexDirection="column" flexGrow={1}>
              <Skeleton lines={3} />
            </Box>
          </Box>
          <EmptyState title="No documents yet" description="Drop images or PDFs on Import to start." compact />
        </Panel>
      </PanelGrid>
      <PanelGrid minItemWidth={38}>
        <Box flexDirection="column" rowGap={1} flexShrink={0}>
          {showAlert ? (
            <Alert
              variant="error"
              title="Could not read page 3"
              onClose={() => {
                setShowAlert(false);
              }}
            >
              The scan is too blurry. Rescan it at 300 dpi or higher.
            </Alert>
          ) : (
            <Alert title="Alert dismissed">
              <Text color="textMuted">Switch sections and come back to see it again.</Text>
            </Alert>
          )}
          <Alert title="Sync paused">Changes are saved locally and upload when you are back online.</Alert>
        </Box>
        <Box flexDirection="column" rowGap={1} flexShrink={0}>
          <Callout variant="warning" title="Large file">
            This PDF has 86 pages. Recognition takes about a minute.
          </Callout>
          <Callout variant="success" title="Export finished">
            invoice-2041.csv · 2 tables · 41 rows
          </Callout>
        </Box>
      </PanelGrid>
    </Box>
  );
}

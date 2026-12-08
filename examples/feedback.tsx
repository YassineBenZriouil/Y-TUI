import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Badge,
  Box,
  Callout,
  EmptyState,
  ProgressBar,
  Skeleton,
  Spinner,
  Tag,
  Text,
  useApp,
  useInput,
  type SpinnerVariant,
} from '../src/index.js';

const spinners: SpinnerVariant[] = ['dots', 'line', 'arc', 'circle', 'bounce', 'blocks', 'bar', 'pulse'];

function Section({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <Box flexDirection="column" bg="card" backgroundClip="padding-box" borderStyle="rounded" borderColor="borderInput" paddingX={2} rowGap={1} flexGrow={1} flexBasis={0}>
      <Text color="textMuted" bold>
        {title.toUpperCase()}
      </Text>
      {children}
    </Box>
  );
}

/** Feedback: progress, spinners, badges and tags, alerts, skeletons and empty states. */
export default function FeedbackExample(): ReactNode {
  const { exit } = useApp();
  const [pages, setPages] = useState(37);
  const [tags, setTags] = useState(['typescript', 'terminal', 'react', 'ybz']);
  const [showAlert, setShowAlert] = useState(true);
  useEffect(() => {
    const t = setInterval(() => {
      setPages((p) => (p >= 120 ? 0 : p + 1));
    }, 120);
    return () => {
      clearInterval(t);
    };
  }, []);
  useInput((e) => {
    if (e.key === 'q') exit();
  });
  return (
    <Box flexDirection="column" paddingX={2} paddingY={1} rowGap={1}>
      <Box columnGap={2}>
        <Section title="Progress">
          <ProgressBar label="Recognising text · page 2 of 2" value={pages} max={120} showValue="fraction" />
          <ProgressBar value={67.3} />
          <ProgressBar label="Done" value={100} variant="done" />
          <ProgressBar label="Upload failed at 41%" value={41} variant="danger" valueText="Failed" />
          <ProgressBar label="Loading rates…" indeterminate />
        </Section>
        <Section title="Spinners">
          <Box flexDirection="column">
            {spinners.map((v) => (
              <Spinner key={v} variant={v} label={v} />
            ))}
          </Box>
        </Section>
      </Box>
      <Box columnGap={2}>
        <Section title="Badges and tags">
          <Box columnGap={1} flexWrap="wrap">
            <Badge>91% confidence</Badge>
            <Badge variant="solid">New</Badge>
            <Badge variant="strong">Needs review</Badge>
            <Badge variant="muted">Queued</Badge>
            <Badge variant="danger" icon="✕">Failed</Badge>
          </Box>
          <Box columnGap={1}>
            <Badge variant="outline">PDF · 1 p</Badge>
            <Badge variant="danger" bordered>
              Failed
            </Badge>
            <Box alignItems="center" columnGap={1}>
              <Badge>⌘K</Badge>
              <Text color="textMuted">search</Text>
              <Badge>esc</Badge>
              <Text color="textMuted">close</Text>
            </Box>
          </Box>
          <Box columnGap={1} flexWrap="wrap">
            {tags.map((t) => (
              <Tag key={t} onRemove={() => { setTags((all) => all.filter((x) => x !== t)); }}>
                {t}
              </Tag>
            ))}
            {tags.length === 0 ? <Text color="textMuted">All tags removed</Text> : null}
          </Box>
        </Section>
        <Section title="Loading">
          <Box columnGap={2}>
            <Skeleton width={8} height={3} />
            <Box flexDirection="column" flexGrow={1}>
              <Skeleton lines={3} />
            </Box>
          </Box>
          <EmptyState
            title="No documents yet"
            description="Drop images or PDFs on Import to start."
            actions={
              <Box borderStyle="rounded" borderColor="borderInput" paddingX={2}>
                <Text>Import files</Text>
              </Box>
            }
          />
        </Section>
      </Box>
      <Box columnGap={2}>
        <Box flexDirection="column" flexGrow={1} flexBasis={0} rowGap={1}>
          {showAlert ? (
            <Alert variant="error" title="Could not read page 3" onClose={() => { setShowAlert(false); }}>
              The scan is too blurry. Rescan it at 300 dpi or higher.
            </Alert>
          ) : null}
          <Alert title="Sync paused">Changes are saved locally and upload when you are back online.</Alert>
        </Box>
        <Box flexDirection="column" flexGrow={1} flexBasis={0} rowGap={1}>
          <Callout variant="warning" title="Large file">
            This PDF has 86 pages. Recognition takes about a minute.
          </Callout>
          <Callout variant="success" title="Export finished">
            invoice-2041.csv · 2 tables · 41 rows
          </Callout>
        </Box>
      </Box>
      <Text color="textGhost">Tab to a tag and press Backspace to remove it · q quits</Text>
    </Box>
  );
}

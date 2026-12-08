import { useState, type ReactNode } from 'react';
import { Badge, Box, Button, Card, Grid, Text } from '../../../src/index.js';

const PLANS = [
  { id: 'free', name: 'Free', price: '$0', note: '1 workspace · 100 pages' },
  { id: 'pro', name: 'Pro', price: '$8', note: 'Unlimited pages · OCR' },
  { id: 'team', name: 'Team', price: '$24', note: 'Shared folders · SSO' },
] as const;

export function Cards(): ReactNode {
  const [plan, setPlan] = useState<string>('pro');
  const [opened, setOpened] = useState(0);
  return (
    <Box flexDirection="column" rowGap={1} flexShrink={0}>
      <Grid minItemWidth={26} gap={1}>
        <Card title="Default" subtitle="bg card, hairline edge" headerRight={<Badge variant="muted">card</Badge>}>
          <Text color="textSecondary">Group related content. Cards hold any component.</Text>
        </Card>
        <Card variant="outlined" title="Outlined" subtitle="no fill, visible edge">
          <Text color="textSecondary">Sits on the page ground. Good for secondary panels.</Text>
        </Card>
        <Card
          variant="elevated"
          title="Elevated"
          subtitle="dialog surface"
          footer={
            <Box justifyContent="flex-end" columnGap={2}>
              <Button size="sm" variant="ghost">
                Later
              </Button>
              <Button size="sm" variant="primary">
                Open
              </Button>
            </Box>
          }
        >
          <Text color="textSecondary">Header, divider and footer slots.</Text>
        </Card>
      </Grid>
      <Box columnGap={1} alignItems="center" flexShrink={0}>
        <Text color="textGhost" bold>
          CHOOSE A PLAN
        </Text>
        <Text color="textMuted">· interactive cards: click, or Tab + Enter</Text>
      </Box>
      <Grid minItemWidth={24} gap={1}>
        {PLANS.map((p) => (
          <Card
            key={p.id}
            eyebrow={p.name.toUpperCase()}
            headerRight={plan === p.id ? <Text bold>✓ selected</Text> : undefined}
            selected={plan === p.id}
            onClick={() => {
              setPlan(p.id);
              setOpened((n) => n + 1);
            }}
            gap={0}
            paddingY={0}
          >
            <Text bold>
              {p.price}
              <Text color="textMuted"> / month</Text>
            </Text>
            <Text color="textMuted" wrap="truncate">
              {p.note}
            </Text>
          </Card>
        ))}
      </Grid>
      <Text color="textGhost">{opened === 0 ? 'Nothing changed yet.' : `Plan changed ${opened} time${opened === 1 ? '' : 's'}.`}</Text>
    </Box>
  );
}

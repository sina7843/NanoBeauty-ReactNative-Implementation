import { radius, space } from '@nano/design-tokens';
import type { EntityRow } from '@nano/contracts';
import { StyleSheet, View } from 'react-native';
import { Badge, Card, Icon, Reveal, Text, type IconName, type Tone } from '../components';
import { t, type StringKey } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';
import { auditItemName, splitDiff } from './readable';

/** Design-system PUB map (bundle.js PublishState): tone, icon and word per lifecycle state. */
const PUB: Record<string, [Tone, IconName]> = {
  draft: ['neutral', 'pencil-simple'],
  review: ['warning', 'clock'],
  scheduled: ['info', 'calendar-check'],
  live: ['success', 'check'],
  paused: ['warning', 'prohibit'],
  ended: ['neutral', 'clock-counter-clockwise'],
  'used up': ['neutral', 'clock-counter-clockwise'],
  unavailable: ['warning', 'prohibit'],
  archived: ['neutral', 'archive'],
};

/** DS-12 PublishState: the campaign/promo phase when there is one, else the publish state. Never colour alone. */
export function PublishState({ state, phase }: { state: EntityRow['state']; phase?: string | null }) {
  const key = phase ?? state;
  const [tone, icon] = PUB[key] ?? PUB.draft!;
  // MOT-07: the badge changes once the server has saved; the new state reveals (Reduce Motion: fade only).
  return (
    <Reveal key={key} speed="state">
      <Badge tone={tone} icon={icon}>
        {phase ? t(`stf.phase.${phase}` as StringKey) : t(`stf.state.${state}`)}
      </Badge>
    </Reveal>
  );
}

/**
 * DS-12 ApprovalItem: what changed (before → after in the `.nb-diff` muted panel), who asked (STF-09). `risk` (a
 * high-risk change while the second approver is on) swaps the header badge for "Second approval" (N-DS-8).
 */
export function ApprovalItem({ name, summary, by, kind, risk }: { name: string; summary: string; by: string; kind?: string; risk?: boolean }) {
  const { colors } = useTheme();
  // One `.nb-diff__row` per "Label: from → to" line; any other summary is shown as plain text.
  const parsed = summary.split('\n').map(splitDiff);
  const diffs = parsed.every(Boolean) ? (parsed as NonNullable<(typeof parsed)[number]>[]) : null;
  return (
    <Card>
      <View style={styles.top}>
        {kind ? (
          <Text variant="overline" tone="inkMuted">
            {kind}
          </Text>
        ) : (
          <View />
        )}
        {risk ? (
          <Badge tone="warning" icon="shield-check">
            {t('appr.second')}
          </Badge>
        ) : (
          <PublishState state="review" />
        )}
      </View>
      <Text variant="headline">{name}</Text>
      {diffs ? (
        <View testID="approval-diff" style={[styles.diff, { backgroundColor: colors.surfaceMuted }]}>
          {diffs.map((diff) => (
            <View
              key={diff.label}
              style={styles.diffRow}
              accessible
              accessibilityLabel={`${diff.label}: ${t('appr.before')} ${diff.before}, ${t('appr.after')} ${diff.after}`}
            >
              <Text variant="caption" tone="inkMuted">
                {diff.label}
              </Text>
              <View style={styles.row}>
                <Text variant="body" tone="inkMuted" style={styles.strike}>
                  {diff.before}
                </Text>
                <Icon name="caret-right" size={14} />
                <Text variant="body" strong>
                  {diff.after}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text variant="body">{summary}</Text>
      )}
      <Text variant="caption" tone="inkMuted">
        {t('appr.by', { name: by })}
      </Text>
    </Card>
  );
}

/**
 * DS-12 AuditEntry: one line of history on a timeline, read-only (STF-12). "**Naz** published 15% off laser packages";
 * an edit adds "Price: ~~From $350~~ → From $320" (NG-ST-14). `itemName` is the item's real name (N-STF-13); the id
 * slug is only the fallback. Render newest first.
 */
export function AuditEntry({
  actor,
  action,
  item,
  itemName,
  change,
  field,
  from,
  to,
  reason,
  time,
  last,
}: {
  actor: string;
  action?: string;
  item: string;
  itemName?: string | null;
  /** A ready-made change line, when there is no field/from/to. */
  change?: string | null;
  field?: string | null;
  from?: string;
  to?: string;
  reason: string | null;
  time: string;
  last?: boolean;
}) {
  const { colors } = useTheme();
  const fallback = auditItemName(item);
  const what = itemName ?? [action ? null : fallback.type, fallback.name].filter(Boolean).join(' · ');
  const diff = field && to !== undefined ? `${field}: ${from ?? '—'} → ${to}` : change;
  return (
    <View style={styles.entry} accessible accessibilityLabel={[[actor, action, what].filter(Boolean).join(' '), diff, reason ? t('audit.reason', { reason }) : null, time].filter(Boolean).join('. ')}>
      <View style={styles.rail}>
        <View style={[styles.dot, { backgroundColor: colors.primary }]} />
        {last ? null : <View style={[styles.line, { backgroundColor: colors.line }]} />}
      </View>
      <View style={styles.entryBody}>
        <Text variant="body">
          <Text variant="label">{actor}</Text> {action ? `${action} ${what}` : what}
        </Text>
        {field && to !== undefined ? (
          <Text variant="caption" tone="inkMuted">
            {`${field}: `}
            {from && from !== '—' ? <Text variant="caption" tone="inkMuted" style={styles.strike}>{from}</Text> : '—'}
            {` → ${to}`}
          </Text>
        ) : change ? (
          <Text variant="caption" tone="inkMuted">
            {change}
          </Text>
        ) : null}
        {reason ? (
          <Text variant="caption" tone="inkMuted">
            {t('audit.reason', { reason })}
          </Text>
        ) : null}
        <Text variant="caption" tone="inkMuted">
          {time}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space['2'] },
  // `.nb-diff`: surface-muted panel, radius-sm, padding 12; each row dt/dd 2 apart, dd items 4 apart.
  diff: { gap: space['2'], padding: space['3'], borderRadius: radius.sm },
  diffRow: { gap: 2 },
  row: { flexDirection: 'row', gap: space['1'], alignItems: 'center', flexWrap: 'wrap' },
  strike: { textDecorationLine: 'line-through' },
  entry: { flexDirection: 'row', gap: space['3'] },
  rail: { width: 12, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  line: { width: 2, flex: 1, marginTop: 2 },
  entryBody: { flex: 1, gap: 2, paddingBottom: space['4'] },
});

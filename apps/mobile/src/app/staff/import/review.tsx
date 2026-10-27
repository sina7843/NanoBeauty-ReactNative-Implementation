import { importReviewSchema, type ImportReview, type ImportRow } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { AsyncStatus, Badge, Banner, Button, Card, Chip, ListGroup, ListRow, StatTile, Text, useToast, type Tone } from '../../../components';
import { useColumns } from '../../../components/grid';
import { FocusPressable } from '../../../components/press';
import { t } from '../../../i18n';
import { problemOf, problemText, useStaffQuery } from '../../../staff/api';
import { FooterRow, StaffLoad, StaffScreen, useTwoColumns } from '../../../staff/StaffScreen';
import { useTheme } from '../../../theme/ThemeProvider';

const UUID = /^[0-9a-f-]{36}$/i;
type Filter = 'all' | 'new' | 'changed' | 'duplicate';
const DECISIONS = ['keep', 'replace', 'both', 'skip'] as const;
/** STF-42 / TAB-07 badge tones: new primary, changed warning, duplicate danger. */
const KIND_TONE: Record<ImportRow['kind'], Tone> = { new: 'primary', changed: 'warning', duplicate: 'danger', invalid: 'danger', conflict: 'warning', unchanged: 'neutral' };

/**
 * `/staff/import/review?id=` — STF-42 (review, conflicts, published) with TAB-07 two columns on tablets. Duplicates
 * must be resolved before the Owner publishes; an Editor submits everything for approval instead.
 */
export default function ImportReviewScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (!id || !UUID.test(id)) return <Redirect href="/staff/import" />;
  return <Review id={id} />;
}

function Review({ id }: { id: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canPublish = !!me?.permissions.includes('content.publish');
  const q = useStaffQuery(['import', id], `/v1/staff/imports/${id}/review`, importReviewSchema);
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<'publish' | 'submit' | null>(null);
  const toast = useToast();
  const twoCol = useTwoColumns();
  const grid = useColumns(3, space['2'], '31%');
  const [tableWidth, setTableWidth] = useState(0);
  const { colors } = useTheme();
  // STF-42 goes back to the column step (N-SEL-21).
  const back = { to: '/staff/import' as const, label: t('imp.columnsBack') };
  const set = (r: ImportReview) => queryClient.setQueryData(['staff', 'import', id], r);

  if (!q.data) return <StaffScreen title={t('imp.reviewTitle')} back={back}><StaffLoad query={q} lines={6} /></StaffScreen>;
  const r = q.data;

  async function decide(row: ImportRow, decision: (typeof DECISIONS)[number]) {
    try {
      const res = await session.authed(`/v1/staff/imports/${id}/decisions`, { method: 'PUT', body: { decisions: { [String(row.index)]: decision } } });
      set(importReviewSchema.parse(res.body));
    } catch (e) {
      setError(problemText(e));
    }
  }
  async function finish(action: 'publish' | 'submit') {
    setBusy(true);
    setError(null);
    try {
      const res = await session.authed(`/v1/staff/imports/${id}/${action}`, { method: 'POST', body: {} });
      setFinished(action);
      set(importReviewSchema.parse(res.body));
      await queryClient.invalidateQueries({ queryKey: ['staff', 'services'] });
    } catch (e) {
      const p = problemOf(e);
      // R4-SEL-3: "Resolve n duplicates" only when there really are some; otherwise the server's own sentence.
      setError(p.kind === 'conflict' && r.counts.unresolved > 0 ? t('imp.resolve', { count: r.counts.unresolved }) : (p.message ?? t('error.body')));
    } finally {
      setBusy(false);
    }
  }

  if (r.result) {
    // ST-11: "Catalogue published" only after a publish; an Editor's submit waits for the Owner.
    const published = (finished ?? (canPublish ? 'publish' : 'submit')) === 'publish';
    const { keptAsDraft = [], ...counts } = r.result;
    return (
      <StaffScreen title={t('imp.reviewTitle')} back={back}>
        <AsyncStatus
          state="success"
          title={published ? t('imp.doneTitle') : t('imp.submittedTitle')}
          reference={r.reference}
          actions={
            <Button variant="secondary" fullWidth onPress={() => router.replace('/staff/services')}>
              {t('imp.open')}
            </Button>
          }
        >
          {published ? doneBody(counts) : t('imp.submittedBody', counts)}
        </AsyncStatus>
        {/* NG-ST-1: incomplete new services stay drafts; the rest of the import went through. */}
        {keptAsDraft.length ? (
          <Banner tone="warning" title={t('imp.keptAsDraft', { count: keptAsDraft.length })}>
            {`${keptAsDraft.map((k) => k.name).join(', ')}. ${t('imp.keptAsDraftBody')}`}
          </Banner>
        ) : null}
      </StaffScreen>
    );
  }

  const rows = r.rows.filter((x) => filter === 'all' || x.kind === filter);
  const listRows = twoCol ? rows.filter((x) => x.kind === 'duplicate') : rows;
  // R4-DS-1: on an 834 pt iPad the table is ~446 wide, so the fixed 90 / 130 columns give way to flexible ones.
  const cols = tableWidth && tableWidth < 700 ? COLS_NARROW : COLS;
  const publishable = r.counts.new + r.counts.changed + r.rows.filter((x) => x.kind === 'duplicate' && (x.decision === 'replace' || x.decision === 'both')).length;
  // Conflicts: one footer action that shows the duplicates to resolve; Save draft / Publish come back after (N-SEL-21).
  const footer = r.counts.unresolved ? (
    <Button fullWidth onPress={() => setFilter('duplicate')}>
      {t('imp.resolve', { count: r.counts.unresolved })}
    </Button>
  ) : (
    <FooterRow>
      {/* Choices are saved on the server as they're made, so Save draft only leaves; nothing goes live. */}
      <Button variant="secondary" fullWidth disabled={busy} onPress={() => (toast({ tone: 'success', message: t('imp.saved') }), router.replace('/staff/services'))}>
        {t('svc.saveDraft')}
      </Button>
      {canPublish ? (
        <Button fullWidth loading={busy} disabled={!publishable} onPress={() => finish('publish')}>
          {t('imp.publish', { count: publishable })}
        </Button>
      ) : (
        <Button fullWidth loading={busy} disabled={!publishable} onPress={() => finish('submit')}>
          {t('imp.submit')}
        </Button>
      )}
    </FooterRow>
  );
  // TAB-07 aside card: the three StatTiles in a 3-column grid, then the banners (N-DS-11).
  const tiles = (
    <View style={twoCol ? styles.asideTiles : styles.tiles} onLayout={twoCol ? grid.onLayout : undefined}>
      {([['new', 'imp.kind.new'], ['changed', 'imp.kind.changed'], ['duplicate', 'imp.duplicates']] as const).map(([k, label]) => (
        <View key={k} style={twoCol ? grid.cell : styles.tile}>
          <StatTile label={t(label)} value={String(r.counts[k])} />
        </View>
      ))}
    </View>
  );
  const banners = (
    <>
      {r.counts.unresolved ? (
        <Banner tone="warning" title={t('imp.resolveFirst')}>
          {t('imp.dupNote', { count: r.counts.duplicate })}
        </Banner>
      ) : null}
      {error ? <Banner tone="danger" title={error} /> : null}
    </>
  );
  const open = (row: ImportRow) => (row.matchId ? () => router.push(`/staff/services/${row.matchId}` as Href) : undefined);
  return (
    <StaffScreen
      title={t('imp.reviewTitle')}
      back={back}
      footer={footer}
      aside={
        twoCol ? (
          <Card>
            <View testID="imp-aside-card" style={styles.asideCard}>
              {tiles}
              {banners}
            </View>
          </Card>
        ) : undefined
      }
    >
      {twoCol ? null : tiles}
      {twoCol ? null : banners}
      <View style={styles.chips}>
        {(['all', 'new', 'changed', 'duplicate'] as Filter[]).map((f) => (
          <Chip key={f} selected={filter === f} onPress={() => setFilter(f)}>
            {/* STF-42 "All 47 · New · Changed · Duplicates"; TAB-07 adds the counts ("New 31"). */}
            {f === 'all' ? `${t('stf.all')} ${r.rows.length}` : `${f === 'duplicate' ? t('imp.duplicates') : t(`imp.kind.${f}`)}${twoCol ? ` ${r.counts[f]}` : ''}`}
          </Chip>
        ))}
      </View>
      {twoCol ? (
        // TAB-07: a table card with a muted header row (Service, Category, Price, Time, Status).
        <View style={[styles.table, { borderColor: colors.line, backgroundColor: colors.surface }]} onLayout={(e) => setTableWidth(e.nativeEvent.layout.width)}>
          <View style={[styles.tr, styles.th, { backgroundColor: colors.surfaceMuted }]}>
            {(['imp.col.service', 'imp.col.category', 'imp.col.price', 'imp.col.time', 'imp.col.status'] as const).map((k, i) => (
              <Text key={k} variant="overline" tone="inkMuted" style={cols[i]}>
                {t(k)}
              </Text>
            ))}
          </View>
          {rows.map((row) => (
            <FocusPressable key={row.index} accessibilityRole={row.matchId ? 'button' : undefined} onPress={open(row)} style={[styles.tr, styles.td, { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Text variant="body" strong style={cols[0]} numberOfLines={2}>
                {row.name || '—'}
              </Text>
              <Text variant="caption" tone="inkMuted" style={cols[1]}>
                {row.category}
              </Text>
              <Text variant="caption" tone="inkMuted" style={[cols[2], styles.num]}>
                {row.price ?? '—'}
              </Text>
              <Text variant="caption" tone="inkMuted" style={[cols[3], styles.num]}>
                {row.minutes ? `${row.minutes} min` : '—'}
              </Text>
              <View style={cols[4]}>
                <Badge tone={KIND_TONE[row.kind]}>{t(`imp.kind.${row.kind}`)}</Badge>
              </View>
            </FocusPressable>
          ))}
        </View>
      ) : null}
      {/* Tablets: only the duplicate rows to resolve sit under the table; none, no box (R4-DS-7). */}
      <ListGroup>
        {listRows.map((row) => (
          <View key={row.index}>
            <ListRow title={row.name || '—'} subtitle={[row.category, row.detail].filter(Boolean).join(' · ')} chevron={!!row.matchId} onPress={open(row)} />
            <View style={styles.rowFoot}>
              <Badge tone={KIND_TONE[row.kind]}>{t(`imp.kind.${row.kind}`)}</Badge>
              {row.kind === 'duplicate' ? (
                <View style={styles.chips}>
                  {DECISIONS.map((d) => (
                    <Chip key={d} selected={row.decision === d} onPress={() => decide(row, d)}>
                      {t(`imp.${d}`)}
                    </Chip>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ))}
      </ListGroup>
      <Text variant="caption" tone="inkMuted">
        {t('imp.nothingLive')}
      </Text>
    </StaffScreen>
  );
}

/** STF-42 "31 new services are live. 9 changes went live. 7 … were skipped …": only the parts that happened. */
function doneBody(c: { created: number; updated: number; waiting: number; skipped: number }) {
  return (['created', 'updated', 'waiting', 'skipped'] as const)
    .filter((k) => c[k] > 0)
    .map((k) => t(`imp.done.${k}`, { count: c[k] }))
    .join(' ');
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  tiles: { flexDirection: 'row', gap: space['2'] },
  asideTiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  asideCard: { gap: space['3'] },
  table: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', gap: space['3'], paddingHorizontal: space['4'] },
  th: { paddingVertical: 10 },
  td: { paddingVertical: space['3'] },
  num: { fontVariant: ['tabular-nums'] },
  tile: { flex: 1 },
  rowFoot: { gap: space['2'], paddingHorizontal: space['4'], paddingBottom: space['3'] },
  actions: { gap: space['2'] },
});

/** TAB-07 column sizes: flex 2 / 1.2 / 1, then fixed 90 and 130. */
const COLS = [{ flex: 2 }, { flex: 1.2 }, { flex: 1 }, { width: 90 }, { width: 130 }] as const;
const COLS_NARROW = [{ flex: 2 }, { flex: 1.2 }, { flex: 1 }, { flex: 0.8 }, { flex: 1 }] as const;

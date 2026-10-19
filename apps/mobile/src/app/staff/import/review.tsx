import { importReviewSchema, type ImportReview, type ImportRow } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { AsyncStatus, Badge, Banner, Button, Chip, ListGroup, ListRow, StatTile, Text, useToast, type Tone } from '../../../components';
import { t } from '../../../i18n';
import { problemOf, problemText, useStaffQuery } from '../../../staff/api';
import { FooterRow, StaffLoad, StaffScreen, useTablet } from '../../../staff/StaffScreen';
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
  const tablet = useTablet();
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
      setError(p.kind === 'conflict' ? t('imp.resolve', { count: r.counts.unresolved }) : (p.message ?? t('error.body')));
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
          {published ? t('imp.doneBody', counts) : t('imp.submittedBody', counts)}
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
  const tiles = (
    <View style={tablet ? styles.asideTiles : styles.tiles}>
      {([['new', 'imp.kind.new'], ['changed', 'imp.kind.changed'], ['duplicate', 'imp.duplicates']] as const).map(([k, label]) => (
        <View key={k} style={tablet ? undefined : styles.tile}>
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
        tablet ? (
          <>
            {tiles}
            {banners}
          </>
        ) : undefined
      }
    >
      {tablet ? null : tiles}
      {tablet ? null : banners}
      <View style={styles.chips}>
        {(['all', 'new', 'changed', 'duplicate'] as Filter[]).map((f) => (
          <Chip key={f} selected={filter === f} onPress={() => setFilter(f)}>
            {f === 'all' ? `${t('stf.all')} ${r.rows.length}` : `${t(`imp.kind.${f}`)} ${r.counts[f]}`}
          </Chip>
        ))}
      </View>
      {tablet ? (
        // TAB-07: a table card with a muted header row (Service, Category, Price, Time, Status).
        <View style={[styles.table, { borderColor: colors.line, backgroundColor: colors.surface }]}>
          <View style={[styles.tr, { backgroundColor: colors.surfaceMuted }]}>
            {(['imp.col.service', 'imp.col.category', 'imp.col.price', 'imp.col.time', 'imp.col.status'] as const).map((k, i) => (
              <Text key={k} variant="caption" strong style={COLS[i]}>
                {t(k)}
              </Text>
            ))}
          </View>
          {rows.map((row) => (
            <Pressable key={row.index} accessibilityRole={row.matchId ? 'button' : undefined} onPress={open(row)} style={[styles.tr, { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Text variant="body" strong style={COLS[0]} numberOfLines={2}>
                {row.name || '—'}
              </Text>
              <Text variant="caption" tone="inkMuted" style={COLS[1]}>
                {row.category}
              </Text>
              <Text variant="caption" tone="inkMuted" style={COLS[2]}>
                {row.price ?? '—'}
              </Text>
              <Text variant="caption" tone="inkMuted" style={COLS[3]}>
                {row.minutes ? `${row.minutes} min` : '—'}
              </Text>
              <View style={COLS[4]}>
                <Badge tone={KIND_TONE[row.kind]}>{t(`imp.kind.${row.kind}`)}</Badge>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      <ListGroup>
        {(tablet ? rows.filter((x) => x.kind === 'duplicate') : rows).map((row) => (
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

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  tiles: { flexDirection: 'row', gap: space['2'] },
  asideTiles: { gap: space['2'] },
  table: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  tr: { flexDirection: 'row', alignItems: 'center', gap: space['2'], paddingHorizontal: space['3'], paddingVertical: space['2'] },
  tile: { flex: 1 },
  rowFoot: { gap: space['2'], paddingHorizontal: space['4'], paddingBottom: space['3'] },
  actions: { gap: space['2'] },
});

/** TAB-07 column sizes: flex 2 / 1.2 / 1, then fixed 90 and 130. */
const COLS = [{ flex: 2 }, { flex: 1.2 }, { flex: 1 }, { width: 90 }, { width: 130 }] as const;

import { reportsSchema, type Reports as ReportData } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, ListGroup, ListRow, SegmentedControl, StatTile, Text } from '../../components';
import { t } from '../../i18n';
import { money } from '../../i18n/format';
import { useStaffQuery } from '../../staff/api';
import { useColumns } from '../../components/grid';
import { StaffScreen } from '../../staff/StaffScreen';

const PERIODS = ['this_month', 'last_month', 'year'] as const;
type Tile = NonNullable<ReportData['tiles']>[number];
const TILES: Tile['key'][] = ['bookingsStarted', 'bookingsCompleted', 'giftCards', 'packages'];

/** "+12%" / "−8%" against the same span before; nothing when there is no earlier number to compare with. */
export function changeOf(tile: Pick<Tile, 'value' | 'previous'>): { change?: string; trend: 'up' | 'down' } {
  if (tile.value === null || tile.previous === null || tile.previous === 0) return { trend: 'up' };
  const pct = Math.round(((tile.value - tile.previous) / tile.previous) * 100);
  return { change: `${pct >= 0 ? '+' : '−'}${Math.abs(pct)}%`, trend: pct >= 0 ? 'up' : 'down' };
}

/**
 * `/staff/reports` — STF-37 (ready, empty): Period This month / Last month / Year, four StatTiles with change and bars,
 * one "Campaign results" group, and the board's empty sentence when nothing happened yet (N-SEL-16, NG-ST-24 g).
 * Only numbers the server really has; anything else says why it isn't available.
 */
export default function Reports() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('this_month');
  const r = useStaffQuery(['reports', period], `/v1/staff/reports?period=${period}`, reportsSchema);
  const grid = useColumns(2, 8, '48%');
  const d = r.data;
  const empty = !!d && !d.bookingsStarted.value && !d.giftCards.count && !d.packages.count && !d.promoCodes.length;
  return (
    <StaffScreen title={t('stf.reports')}>
      <SegmentedControl label={t('rep.period')} options={PERIODS.map((p) => t(`rep.${p}`))} value={t(`rep.${period}`)} onChange={(v) => setPeriod(PERIODS.find((p) => t(`rep.${p}`) === v)!)} />
      {d ? (
        <>
          <View style={styles.grid} onLayout={grid.onLayout}>
            {(d.tiles ?? []).map((tile) => {
              // R4-SEL-11: gift cards sold in money ("$350"); sales tiles change by number sold ("+1"), bookings by percent.
              const pct = changeOf(tile);
              const d = tile.countDelta;
              const c = d === null || d === undefined ? pct : { change: `${d >= 0 ? '+' : '−'}${Math.abs(d)}`, trend: d < 0 ? ('down' as const) : ('up' as const) };
              return (
                <View key={tile.key} style={grid.cell}>
                  <StatTile
                    label={t(`rep.tile.${tile.key}`)}
                    value={tile.value === null ? undefined : tile.unit === 'cents' ? money(tile.value / 100) : String(tile.value)}
                    state={tile.value === null || empty ? 'empty' : 'ready'}
                    change={c.change}
                    trend={c.trend}
                    bars={tile.bars}
                    period={t(`rep.vs.${period}`)}
                  />
                  {tile.unavailable ? (
                    <Text variant="caption" tone="inkMuted">
                      {tile.unavailable}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
          {/* R5-STF-15: STF-37 empty = the tiles in their empty state plus the board's plain sentence. */}
          {empty ? (
            <Text variant="caption" tone="inkMuted">
              {t(`rep.empty.${period}`)}
            </Text>
          ) : d.campaigns.length ? (
            <ListGroup header={t('rep.campaigns')}>
              {d.campaigns.map((c) => (
                <ListRow
                  key={c.id}
                  title={c.title}
                  subtitle={[c.views, c.taps, c.bookings].every((m) => m.value === null) ? t('rep.notMeasured') : [t('rep.viewsN', { n: c.views.value ?? '—' }), t('rep.tapsN', { n: c.taps.value ?? '—' }), t('rep.bookingsN', { n: c.bookings.value ?? '—' })].join(' · ')}
                  value={c.promo ? `${c.promo.code} × ${c.promo.uses}` : undefined}
                  chevron={false}
                />
              ))}
            </ListGroup>
          ) : null}
        </>
      ) : r.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => r.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        // STF-37 state=loading: the four StatTiles in state=loading, not a generic skeleton.
        <View style={styles.grid} onLayout={grid.onLayout}>
          {TILES.map((key) => (
            <View key={key} style={grid.cell}>
              <StatTile label={t(`rep.tile.${key}`)} state="loading" />
            </View>
          ))}
        </View>
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] } });

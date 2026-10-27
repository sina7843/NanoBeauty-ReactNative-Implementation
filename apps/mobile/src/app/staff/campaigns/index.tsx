import { campaignDraftSchema, entitySchema, type EntityRow } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Badge, Button, Card, Chip, Dialog, IconButton, SegmentedControl, Text, useToast } from '../../../components';
import { t } from '../../../i18n';
import type { SheetAction } from '../../../staff/ActionSheet';
import { problemText } from '../../../staff/api';
import { EntityList } from '../../../staff/EntityList';
import { useSettings } from '../../../settings/useSettings';
import { useTheme } from '../../../theme/ThemeProvider';
import { StaffScreen } from '../../../staff/StaffScreen';
import { startNewDraft } from '../../../staff/useEntityEditor';

const TEMPLATES = ['halloween', 'canada_day', 'black_friday', 'holidays', 'own'] as const;

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** "2026-10-20" for an instant, in the clinic's zone. */
const dayKey = (iso: string, tz: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: tz });
const short = (key: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${key}T12:00:00Z`));

/**
 * STF-05 calendar: one month (‹ › to move), Monday first, days with a campaign tinted, and a badge per campaign in
 * that month ("Halloween glow · 20 Oct – 1 Nov"; one that started earlier reads "until 31 Oct"). Dates are clinic dates.
 */
function Calendar({ rows }: { rows: EntityRow[] }) {
  const { colors } = useTheme();
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const [ym, setYm] = useState(() => dayKey(new Date().toISOString(), tz).slice(0, 7));
  const [y, m] = ym.split('-').map(Number) as [number, number];
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const first = `${ym}-01`;
  const last = `${ym}-${String(days).padStart(2, '0')}`;
  const spans = rows
    .filter((r) => r.range && r.state !== 'archived')
    .map((r) => ({ r, start: dayKey(r.range!.start, tz), end: dayKey(r.range!.end, tz) }))
    .filter((s) => s.start <= last && s.end >= first)
    .sort((a, b) => a.start.localeCompare(b.start));
  const shift = (n: number) => setYm(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  const title = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${first}T12:00:00Z`));
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`)];
  return (
    <Card>
      <View style={styles.monthHead}>
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
        <View style={styles.nav}>
          <IconButton icon="caret-left" label={t('cmp.prevMonth')} onPress={() => shift(-1)} />
          <IconButton icon="caret-right" label={t('cmp.nextMonth')} onPress={() => shift(1)} />
        </View>
      </View>
      <View style={styles.grid}>
        {WEEKDAYS.map((d, i) => (
          <Text key={`w${i}`} variant="caption" tone="inkMuted" style={styles.cell} importantForAccessibility="no">
            {d}
          </Text>
        ))}
        {cells.map((d, i) => {
          const on = !!d && spans.some((s) => s.start <= d && s.end >= d);
          return (
            <Text key={d ?? `e${i}`} variant="caption" style={[styles.cell, styles.day, on ? { backgroundColor: colors.surfaceTint } : null]}>
              {d ? String(Number(d.slice(8))) : ''}
            </Text>
          );
        })}
      </View>
      {spans.map((s) => (
        <View key={s.r.id} style={styles.start}>
          <Badge tone={s.start >= first ? 'primary' : 'info'}>
            {s.start >= first ? `${s.r.name} · ${short(s.start)} – ${short(s.end)}` : `${s.r.name} · ${t('cmp.until', { date: short(s.end) })}`}
          </Badge>
        </View>
      ))}
    </Card>
  );
}

/**
 * `/staff/campaigns` — STF-05 list and calendar. Each row's "More actions" sheet has Pause / Resume, End now,
 * Duplicate and Archive (view=menu). "New campaign" picks a template, then opens an unsaved STF-06 editor.
 */
export default function Campaigns() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const canPublish = !!me?.permissions.includes('selling.publish');
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [picking, setPicking] = useState(false);
  const [template, setTemplate] = useState<(typeof TEMPLATES)[number]>('own');
  const [loading, setLoading] = useState(false);
  const [ending, setEnding] = useState<EntityRow | null>(null);

  async function start() {
    setLoading(true);
    try {
      const prefill = campaignDraftSchema.partial().parse((await session.authed(`/v1/staff/campaign-templates/${template}`)).body);
      startNewDraft('campaigns', { ...prefill, template });
      setPicking(false);
      router.push('/staff/campaigns/new' as Href);
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setLoading(false);
    }
  }

  async function run(row: EntityRow, action: 'pause' | 'resume' | 'end' | 'duplicate') {
    setLoading(true);
    try {
      const res = await session.authed(`/v1/staff/campaigns/${encodeURIComponent(row.id)}/${action}`, { method: 'POST', body: action === 'duplicate' ? {} : { version: row.version } });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'campaigns'] });
      if (action === 'duplicate') {
        toast({ tone: 'success', message: t('cmp.duplicated') });
        router.push(`/staff/campaigns/${entitySchema.parse(res.body).id}` as Href);
      }
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setLoading(false);
      setEnding(null);
    }
  }

  // Lifecycle rows only for a live campaign that hasn't ended; Duplicate for any published one.
  const rowActions = (r: EntityRow): SheetAction[] => {
    const out: SheetAction[] = [];
    const running = r.phase === 'live' || r.phase === 'scheduled' || r.phase === 'paused';
    if (canPublish && running) {
      out.push(r.phase === 'paused' ? { label: t('cmp.resume'), onPress: () => run(r, 'resume') } : { label: t('cmp.pause'), icon: 'pause', onPress: () => run(r, 'pause') });
      out.push({ label: t('cmp.end'), icon: 'stop', onPress: () => setEnding(r) });
    }
    if (r.state !== 'draft') out.push({ label: t('cmp.duplicateTitle'), caption: t('cmp.duplicateCaption'), icon: 'copy', onPress: () => run(r, 'duplicate') });
    return out;
  };

  return (
    <StaffScreen
      title={t('stf.campaigns')}
      tabletFooter
      footer={
        <Button icon="plus" fullWidth onPress={() => setPicking(true)}>
          {t('cmp.new')}
        </Button>
      }
    >
      <EntityList
        plural="campaigns"
        publishPermission="selling.publish"
        showFilters={false}
        searchPlaceholder={t('cmp.search')}
        rowActions={rowActions}
        header={
          <SegmentedControl label={t('cmp.view')} options={[t('cmp.list'), t('cmp.calendar')]} value={view === 'list' ? t('cmp.list') : t('cmp.calendar')} onChange={(v) => setView(v === t('cmp.list') ? 'list' : 'calendar')} />
        }
        render={view === 'calendar' ? (rows) => <Calendar rows={rows} /> : undefined}
      />
      <Dialog visible={picking} title={t('cmp.pickTemplate')} confirmLabel={t('cmp.new')} cancelLabel={t('common.cancel')} loading={loading} onConfirm={start} onCancel={() => setPicking(false)}>
        <View style={styles.chips}>
          {TEMPLATES.map((k) => (
            <Chip key={k} selected={template === k} onPress={() => setTemplate(k)}>
              {t(`cmp.template.${k}`)}
            </Chip>
          ))}
        </View>
        <Text variant="caption" tone="inkMuted">
          {t('cmp.templateHint')}
        </Text>
      </Dialog>
      <Dialog
        visible={!!ending}
        title={t('cmp.endTitle', { name: ending?.name ?? '' })}
        confirmLabel={t('cmp.end')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={loading}
        onConfirm={() => ending && run(ending, 'end')}
        onCancel={() => setEnding(null)}
      >
        <Text variant="body" tone="inkMuted">
          {t('cmp.endBody')}
        </Text>
      </Dialog>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'], marginBottom: space['2'] },
  monthHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 2, marginVertical: space['2'] },
  // 7 columns: 100% / 7.
  cell: { width: `${100 / 7}%`, textAlign: 'center', fontVariant: ['tabular-nums'] },
  day: { paddingVertical: 6, borderRadius: radius.sm, overflow: 'hidden' },
  start: { alignItems: 'flex-start', marginTop: space['1'] },
});

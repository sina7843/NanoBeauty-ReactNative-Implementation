import { inboxPageSchema, staffHomeSchema, staffSummarySchema, todaySchema, type Permission, type StaffHome as StaffHomeData } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, Icon, ListGroup, QueueItem, Text, type IconName } from '../../components';
import { FocusPressable, pressFeedback } from '../../components/press';
import { t, type StringKey } from '../../i18n';
import { ageLabel, clinicTime, money, moneyExact, sinceLabel } from '../../i18n/format';
import { clinicHour } from '../../home/MemberHome';
import { useNow } from '../../lib/useNow';
import { useSettings } from '../../settings/useSettings';
import { useStaffQuery } from '../../staff/api';
import { StaffScreen } from '../../staff/StaffScreen';
import { useTheme } from '../../theme/ThemeProvider';

/** Every publish permission: the API's approvals queue accepts any of them (ST-23). */
const PUBLISH: Permission[] = ['content.publish', 'selling.publish', 'professionals.publish', 'policies.publish'];

/** `ownerOnly`: shown only to a person who holds `team.manage` (R5-STF-2). */
type Item = { label: StringKey; href: Href; icon: IconName; needs: Permission[]; ownerOnly?: true };
const REDEEM: Item = { label: 'stf.redeem', href: '/staff/redeem', icon: 'hand-coins', needs: ['value.redeem'] };
const LOOKUP: Item = { label: 'stf.lookup', href: '/staff/lookup', icon: 'magnifying-glass', needs: ['value.lookup'] };
const SECTIONS: { title: StringKey; items: Item[] }[] = [
  {
    title: 'stf.section.frontDesk',
    items: [
      REDEEM,
      LOOKUP,
      { label: 'stf.customers', href: '/staff/customers', icon: 'users', needs: ['customers.view'] },
    ],
  },
  {
    title: 'stf.section.content',
    items: [
      { label: 'stf.services', href: '/staff/services', icon: 'list-checks', needs: ['content.draft'] },
      { label: 'stf.categories', href: '/staff/taxonomy', icon: 'sliders-horizontal', needs: ['content.draft'] },
      // STF-40 FAQ belongs to one treatment: the tile opens the services list in pick mode (R4-STF-14).
      { label: 'stf.faq', href: '/staff/services?pick=faq' as Href, icon: 'question', needs: ['content.draft'] },
      { label: 'stf.media', href: '/staff/media', icon: 'image', needs: ['content.draft'] },
      // NANO-17 STF-48: before/after pairs and their consent switch (the Owner changes them; an Editor reads).
      { label: 'stfres.tile', href: '/staff/results' as Href, icon: 'eye', needs: ['content.draft'] },
      { label: 'stf.import', href: '/staff/import', icon: 'file-arrow-up', needs: ['content.draft'] },
      { label: 'stf.supportContent', href: '/staff/support-content', icon: 'note-pencil', needs: ['content.draft'] },
    ],
  },
  {
    title: 'stf.section.selling',
    items: [
      { label: 'stf.campaigns', href: '/staff/campaigns', icon: 'megaphone', needs: ['selling.draft'] },
      { label: 'stf.packages', href: '/staff/packages', icon: 'package', needs: ['selling.draft'] },
      // One "Gift cards" tile opens STF-17; a single card's actions (STF-18) are reached from Value lookup (N-STF-1).
      { label: 'stf.giftCards', href: '/staff/gift-cards/settings', icon: 'gift', needs: ['giftcard.settings'] },
      { label: 'stf.promoCodes', href: '/staff/promo-codes', icon: 'ticket', needs: ['selling.draft'] },
      { label: 'stf.homeLayout', href: '/staff/home-layout', icon: 'house', needs: ['selling.draft'] },
      { label: 'stf.push', href: '/staff/push', icon: 'bell', needs: ['push.send'] },
    ],
  },
  {
    title: 'stf.section.people',
    items: [
      // STF-01 role=Owner: Customers sits under People (R5-STF-2).
      { label: 'stf.customers', href: '/staff/customers', icon: 'users', needs: ['customers.view'], ownerOnly: true },
      { label: 'stf.professionals', href: '/staff/professionals', icon: 'user-circle', needs: ['professionals.draft'] },
      { label: 'stf.team', href: '/staff/team', icon: 'user-gear', needs: ['team.manage'] },
    ],
  },
  {
    title: 'stf.section.reports',
    items: [
      { label: 'stf.clinicInfo', href: '/staff/settings/clinic', icon: 'storefront', needs: ['clinic.manage'] },
      { label: 'stf.rules', href: '/staff/settings/rules', icon: 'gear', needs: ['rules.manage'] },
      { label: 'stf.policies', href: '/staff/policies', icon: 'shield-check', needs: ['policies.draft'] },
      { label: 'stf.reports', href: '/staff/reports', icon: 'chart-bar', needs: ['reports.view'] },
      { label: 'stf.audit', href: '/staff/audit', icon: 'clock-counter-clockwise', needs: ['audit.view'] },
      { label: 'stf.approvals', href: '/staff/approvals', icon: 'list-checks', needs: PUBLISH },
    ],
  },
];

/** One STF-01 tile: icon, optional count, label. Three to a row. */
function Tile({ label, icon, count, onPress }: { label: string; icon: IconName; count?: number; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <FocusPressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
      onPress={onPress}
      {...pressFeedback([styles.tile, { backgroundColor: colors.surface, borderColor: colors.line }], { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
    >
      <View style={styles.tileTop}>
        <Icon name={icon} size={20} tone="primary" />
        {count === undefined ? null : (
          <Text variant="headline" tone="inkDisplay">
            {String(count)}
          </Text>
        )}
      </View>
      <Text variant="caption" strong>
        {label}
      </Text>
    </FocusPressable>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

/**
 * `/staff` — STF-01 tile grid. Today counts, then sections built from the server's permissions (D34): a role sees
 * only what it can use, and every gate matches the API's (ST-23).
 */
export default function StaffHome() {
  const router = useRouter();
  const { me } = useAuth();
  const can = (any: Permission[]) => any.some((p) => !!me?.permissions.includes(p));
  const summary = useStaffQuery(['summary'], '/v1/staff/summary', staffSummarySchema, !!me?.permissions.length);
  const today = useStaffQuery(['today'], '/v1/staff/today', todaySchema, can(['today.view']));
  const inbox = useStaffQuery(['inbox', 'open'], '/v1/staff/inbox?status=open', inboxPageSchema, can(['inbox.manage']));
  // R5-STF-2 (owner answer 29 Oct): the Owner has no Front desk section; Redeem and Value lookup stay, in the Today grid.
  const owner = can(['team.manage']);
  const visible = SECTIONS.filter((s) => !(owner && s.title === 'stf.section.frontDesk'))
    .map((s) => ({ ...s, items: s.items.filter((i) => (!i.ownerOnly || owner) && can(i.needs)) }))
    .filter((s) => s.items.length);
  const ownerDesk = owner ? [REDEEM, LOOKUP].filter((i) => can(i.needs)) : [];
  const waiting = summary.data;
  // STF-01 v1.4 (HOME-SPEC §3): the Today hero and "Needs you" come from one call, already filtered by role. The old
  // e-Transfer queue item is the first "Needs you" row now.
  const home = useStaffQuery(['home'], '/v1/staff/home', staffHomeSchema, !!me?.permissions.length);
  const go = (href: Href) => () => router.push(href);
  return (
    <StaffScreen title={t('stf.home')} back={{ to: '/account', label: t('acc.title') }}>
      {home.data ? <TodayHero kpis={home.data.kpis} name={me?.customer.firstName ?? null} /> : null}
      {home.data?.needs.length ? (
        <>
          <Text variant="overline" tone="inkMuted" accessibilityRole="header">
            {t('stf.needs')}
          </Text>
          <ListGroup>
            {home.data.needs.map((n) => (
              <NeedRow key={n.key} need={n} />
            ))}
          </ListGroup>
        </>
      ) : null}
      {can(['today.view', 'inbox.manage']) || ownerDesk.length ? (
        <>
          <Text variant="overline" tone="inkMuted">
            {t('stf.today')}
          </Text>
          <Grid>
            {can(['today.view']) ? <Tile label={t('stf.tile.visits')} icon="calendar-check" count={today.data?.visits.length} onPress={go('/staff/today')} /> : null}
            {can(['today.view']) ? <Tile label={t('stf.tile.requests')} icon="tray" count={today.data?.requests.length} onPress={go('/staff/today')} /> : null}
            {can(['inbox.manage']) ? <Tile label={t('stf.tile.inbox')} icon="chat-circle-text" count={inbox.data?.total} onPress={go('/staff/inbox')} /> : null}
            {ownerDesk.map((i) => (
              <Tile key={i.label} label={t(i.label)} icon={i.icon} onPress={go(i.href)} />
            ))}
          </Grid>
        </>
      ) : null}
      {waiting && waiting.myWaiting > 0 && !can(PUBLISH) ? (
        <Banner tone="info" title={t('stf.myWaitingTitle')}>
          {t('stf.myWaiting', { count: waiting.myWaiting })}
        </Banner>
      ) : null}
      {visible.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text variant="overline" tone="inkMuted">
            {t(section.title)}
          </Text>
          <Grid>
            {section.items.map((i) => (
              <Tile key={i.label} label={t(i.label)} icon={i.icon} count={i.label === 'stf.approvals' && waiting?.waitingApprovals ? waiting.waitingApprovals : undefined} onPress={go(i.href)} />
            ))}
          </Grid>
        </View>
      ))}
    </StaffScreen>
  );
}

/** STF-01 Today hero (brand): the clinic date, the greeting in clinic time and three KPIs for the role. */
function TodayHero({ kpis, name }: { kpis: StaffHomeData['kpis']; name: string | null }) {
  const { colors } = useTheme();
  const stack = useWindowDimensions().fontScale >= 1.5; // NF-94: one column from 150 % text
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const now = useNow();
  const hour = clinicHour(now, zone);
  const date = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: zone }).format(new Date(now));
  const hello = hour < 12 ? 'stf.hello.morning' : hour < 18 ? 'stf.hello.afternoon' : 'stf.hello.evening';
  return (
    <View style={[styles.hero, { backgroundColor: colors.surfaceBrand }]}>
      <View>
        <Text variant="overline" tone="onBrand">
          {date}
        </Text>
        {name ? (
          <Text variant="titleLg" tone="onBrand" accessibilityRole="header">
            {t(hello, { name })}
          </Text>
        ) : null}
      </View>
      {kpis.length ? (
        <View style={[styles.kpis, stack && styles.kpisStack]}>
          {kpis.map((kpi) => {
            const value = kpi.key === 'paidAheadCAD' ? money(kpi.value) : String(kpi.value);
            const label = t(`stf.kpi.${kpi.key}`);
            return (
              <View key={kpi.key} style={[styles.kpi, stack && styles.kpiStack, { borderColor: colors.onBrand }]} accessible accessibilityLabel={`${label}, ${value}`}>
                <Text variant="titleLg" tone="onBrand">
                  {value}
                </Text>
                <Text variant="caption" tone="onBrand">
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

type Need = StaffHomeData['needs'][number];
const NEED: Record<Need['key'], { icon: IconName; href: Href }> = {
  etransfers: { icon: 'hand-coins', href: '/staff/etransfers' as Href },
  applyAtCheckout: { icon: 'receipt', href: '/staff/customers' as Href },
  paidNotBooked: { icon: 'hourglass-medium', href: '/staff/customers' as Href },
  missingPhotos: { icon: 'note-pencil', href: '/staff/services' as Href },
  clinicDetails: { icon: 'info', href: '/staff/settings/rules' as Href },
};

/** What one "Needs you" row says: the count in the title, what to do in the subtitle, the oldest item's age. */
function needCopy(need: Need, zone: string): { title: string; subtitle: string | null; status: 'new' | 'waiting' | 'done'; since?: string; href: Href } {
  const n = need.count;
  const { href } = NEED[need.key];
  switch (need.key) {
    case 'etransfers':
      return n === 0
        ? { title: t('stf.need.etransfers', { count: 0 }), subtitle: t('stf.need.etransfersDone'), status: 'done', href }
        : {
            title: t('stf.need.etransfers', { count: n }),
            subtitle: need.overdueName ? t('et.tileOverdueName', { name: need.overdueName }) : t('stf.need.etransfersSub'),
            status: 'new',
            since: need.since ? ageLabel(need.since) : undefined,
            href,
          };
    case 'applyAtCheckout': {
      const f = need.first;
      return {
        title: t('stf.need.apply', { count: n }),
        subtitle: f ? t(`stf.need.apply.${f.plan}`, { name: f.name, amount: moneyExact(f.amountCAD), time: clinicTime(f.visitAt, zone) }) : null,
        status: 'new',
        since: t('stf.need.today'),
        // STF-27 for the one customer; the customer list when there are more.
        href: f && n === 1 ? ({ pathname: '/staff/customers/[id]', params: { id: f.customerId } } as Href) : href,
      };
    }
    case 'paidNotBooked':
      return {
        title: t('stf.need.unbooked', { count: n }),
        subtitle: need.remindDays ? t('stf.need.unbookedSub', { count: need.remindDays }) : null,
        status: 'waiting',
        since: need.since ? sinceLabel(need.since) : undefined,
        href,
      };
    case 'missingPhotos':
      return { title: t('stf.need.photos', { count: n }), subtitle: t('stf.need.photosSub', { count: n }), status: 'new', href };
    case 'clinicDetails':
      return { title: t('stf.need.clinic', { count: n }), subtitle: t('stf.need.clinicSub'), status: 'new', href };
  }
}

function NeedRow({ need }: { need: Need }) {
  const router = useRouter();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const row = needCopy(need, zone);
  return <QueueItem icon={NEED[need.key].icon} title={row.title} subtitle={row.subtitle} status={row.status} since={row.since} onPress={() => router.push(row.href)} />;
}

const styles = StyleSheet.create({
  section: { gap: space['2'] },
  // STF-01 Today hero: brand surface, radius-xl, 18 padding; KPI tiles outlined in on-brand.
  hero: { gap: 14, padding: 18, borderRadius: radius.xl },
  kpis: { flexDirection: 'row', gap: space['2'] },
  kpisStack: { flexDirection: 'column' },
  kpiStack: { flex: 0, alignSelf: 'stretch' },
  kpi: { flex: 1, gap: space['0-5'], padding: 10, borderRadius: radius.md, borderWidth: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  // Three per row: (100% − two 8 pt gaps) / 3.
  // STF-01 tile: radius.md, padding 10 / 8 / 10 / 10.
  tile: { flexBasis: '31%', flexGrow: 1, maxWidth: '33%', minHeight: 72, gap: space['1'], paddingTop: 10, paddingRight: 8, paddingBottom: 10, paddingLeft: 10, borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});

import { inboxPageSchema, staffEtransferListSchema, staffSummarySchema, todaySchema, type Permission } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, Icon, ListGroup, QueueItem, Text, type IconName } from '../../components';
import { FocusPressable, pressFeedback } from '../../components/press';
import { t, type StringKey } from '../../i18n';
import { ageLabel } from '../../i18n/format';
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
  // STF-01 (NANO-16): "e-Transfers to confirm" for holders of prepay.etransfer.confirm; the server sends null to others.
  const et = can(['prepay.etransfer.confirm']) ? (waiting?.etransfers ?? null) : null;
  // The oldest waiting one names the overdue hint and the age ("Emma Wilson’s is over a day old · 27 h").
  const etList = useStaffQuery(['etransfers', 'pending'], '/v1/staff/etransfers?view=pending', staffEtransferListSchema, !!et && et.pending > 0);
  const oldest = etList.data?.rows[0];
  const oldestName = oldest?.customer.name;
  const go = (href: Href) => () => router.push(href);
  return (
    <StaffScreen title={t('stf.home')} back={{ to: '/account', label: t('acc.title') }}>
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
      {et ? (
        <ListGroup>
          <QueueItem
            icon="hand-coins"
            title={t('et.tile', { count: et.pending })}
            subtitle={et.overdue === 1 && oldest?.overdue && oldestName ? t('et.tileOverdueName', { name: oldestName }) : et.overdue > 0 ? t('et.tileOverdue', { count: et.overdue }) : null}
            status={et.pending > 0 ? 'new' : 'done'}
            since={et.pending > 0 && oldest ? ageLabel(oldest.sentAt ?? oldest.createdAt) : undefined}
            onPress={go('/staff/etransfers' as Href)}
          />
        </ListGroup>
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

const styles = StyleSheet.create({
  section: { gap: space['2'] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  // Three per row: (100% − two 8 pt gaps) / 3.
  // STF-01 tile: radius.md, padding 10 / 8 / 10 / 10.
  tile: { flexBasis: '31%', flexGrow: 1, maxWidth: '33%', minHeight: 72, gap: space['1'], paddingTop: 10, paddingRight: 8, paddingBottom: 10, paddingLeft: 10, borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});

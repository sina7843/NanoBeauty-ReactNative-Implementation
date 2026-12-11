import type { Catalog, Instrument, Visit } from '@nano/contracts';
import type { Href } from 'expo-router';
import { radius, space } from '@nano/design-tokens';
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useInbox } from '../../account/queries';
import { useAuth } from '../../auth/AuthProvider';
import { NotSynced } from '../../booking/NotSynced';
import { bookableService } from '../../booking/summary';
import { addVisitToCalendar, byClock, careBeforeCount, useVisits } from '../../booking/visits';
import {
  AppointmentPass,
  Badge,
  Banner,
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  ListGroup,
  ListRow,
  Logo,
  OfferCard,
  PhotoFrame,
  RatingSummary,
  Screen,
  Skeleton,
  Text,
  useToast,
} from '../../components';
import { imageFor } from '../../content/images';
import { effectiveState, useServerNow } from '../../content/offerClock';
import { useCatalog, useHomeContent } from '../../content/queries';
import { t } from '../../i18n';
import { useNow } from '../../lib/useNow';
import { clinicDate, clinicDay, clinicTime, money, moneyExact, savedAtLabel } from '../../i18n/format';
import { useIsOnline } from '../../lib/network';
import { cents, useWallet } from '../../payments/queries';
import { useBookedDeposit, usePrepay } from '../../payments/prepay';
import { FocusPressable } from '../../components/press';
import { useTheme } from '../../theme/ThemeProvider';
import { useSettings } from '../../settings/useSettings';
import { packageParts } from '../../payments/InstrumentView';

/**
 * HOM-01 guest home and the signed-in home. Priority (DISC 11): next visit, booking, value, then at most two
 * server-ordered offers. Nothing personal is shown that the server hasn't provided: visits arrive with the
 * Fresha read-back (NANO-04) and balances with the wallet (NANO-06), so until then the hand-off card says so.
 */
const greetingKey = (hour: number) => (hour < 12 ? 'home.goodMorning' : hour < 18 ? 'home.goodAfternoon' : 'home.goodEvening');

export default function Home() {
  const router = useRouter();
  const online = useIsOnline();
  const { status, me } = useAuth();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  // NG-FE-other i: the Main "Link not found" note has no dismiss X; it clears when Home loses focus.
  const navigation = useNavigation();
  useFocusEffect(
    useCallback(
      () => () => {
        if (notice) navigation.setParams({ notice: undefined } as never);
      },
      [notice, navigation],
    ),
  );
  const home = useHomeContent();
  const catalog = useCatalog();
  const settings = useSettings().data?.data;
  const zone = settings?.clinic.timezone ?? 'America/Vancouver';
  const signedIn = status === 'signedIn';
  const visitsQuery = useVisits();
  const visitsSavedAt = visitsQuery.data?.savedAt;
  const unread = useInbox().data?.unread ?? 0;
  const mode = settings?.settings.bookingMode ?? 'handoff';
  // HOM-03: no upcoming visit but a finished one → the Last visit card with Book again (and no floating Book).
  const visits = visitsQuery.data?.data;
  // NG-BV-8: a visit whose start has passed is never the next one (a saved copy may be days old). The clock is read
  // once per mount, not on every render.
  const now = useNow();
  const clocked = visits ? byClock(visits, now) : undefined;
  const lastVisit = signedIn && visits && clocked && visits.sync !== 'not_connected' && !clocked.upcoming.length ? clocked.past.find((v) => v.status === 'completed') : undefined;

  // Server state, moved toward "expired" by the server clock while Home stays open (PROMO 09).
  const serverNow = useServerNow(home.data?.data.serverTime, home.data?.savedAt);
  const offers = (home.data?.data.offers ?? [])
    .map((o) => ({ ...o, state: effectiveState(o, serverNow) }))
    .filter((o) => o.state !== 'expired');
  const concerns = (catalog.data?.data.concerns ?? []).filter((c) => c.homeRank !== null).sort((a, b) => a.homeRank! - b.homeRank!);

  const prepayCard = usePrepayCard();

  const offlineBanner =
    online === false ? (
      <Banner tone="offline" title={t('offline.title')}>
        {signedIn ? signedInOffline(visitsSavedAt, zone) : t('home.offlineBody')}
      </Banner>
    ) : null;

  return (
    <Screen
      tabbed
      // Content gaps per board: Main 20, HOM-02 16 (NG-FE-other j).
      gap={signedIn ? undefined : space['5']}
      fab={
        signedIn && !lastVisit ? (
          <Button icon="calendar-plus" onPress={() => router.push('/book/service')}>
            {t('home.bookShort')}
          </Button>
        ) : undefined
      }
    >
      <View style={styles.header}>
        <Logo height={signedIn ? 30 : 38} />
        {signedIn ? (
          // HOM-02 / HOM-03: Messages (dot while something is unread), then Account.
          <View style={styles.headerActions}>
            <IconButton icon="bell" label={t('inbox.title')} badge={unread > 0} onPress={() => router.push('/account/inbox')} />
            <IconButton icon="user-circle" label={t('nav.account')} variant="tonal" onPress={() => router.push('/account')} />
          </View>
        ) : status === 'guest' ? (
          // Guests browse freely (AUTH 01); sign-in is offered, never forced.
          <Button variant="tertiary" size="sm" onPress={() => router.push('/auth/phone')}>
            {t('home.signIn')}
          </Button>
        ) : null}
      </View>

      {/* Guest Main keeps the offline banner above the hero; signed in it follows the greeting (HOM-02 offline). */}
      {signedIn ? null : offlineBanner}
      {notice === 'oldlink' ? (
        <Banner tone="info" title={t('link.notFound.title')}>
          {t('link.notFound.body')}
        </Banner>
      ) : null}

      {signedIn ? (
        <>
          {me?.customer.firstName ? (
            <Text variant="displayMd" accessibilityRole="header">
              {/* HOM-03 "Welcome back, Maria" with the Last visit card; HOM-02 "Good morning, Maria" otherwise (device clock). */}
              {lastVisit
                ? t('home.welcomeBack', { name: me.customer.firstName })
                : t(greetingKey(new Date(now).getHours()), { name: me.customer.firstName })}
            </Text>
          ) : null}
          {offlineBanner}
          {/* NANO-16 HOM-02 prepay: the deposit card sits above every other card; any visit pass below goes compact. */}
          {prepayCard}
          <NextVisit zone={zone} compact={online === false || !!prepayCard} eyebrow={mode === 'inapp' ? t('pass.nextVisit') : t('pass.fresha')} catalog={catalog.data?.data} />
          {lastVisit ? <LastVisit visit={lastVisit} zone={zone} mode={mode} catalog={catalog.data?.data} /> : null}
          <YourValue />
        </>
      ) : (
        <View style={styles.hero}>
          {home.data ? (
            <>
              {/* Main board: 28 px corners; a shallow crop while a banner (offline, old link) takes the room. */}
              <View style={styles.heroPhoto}>
                <PhotoFrame
                  rounded={false}
                  source={imageFor(home.data.data.hero.photo)}
                  alt={home.data.data.hero.alt}
                  ratio={online === false || notice === 'oldlink' ? '16 / 5.6' : settings?.settings.ratingLine.on ? '16 / 9' : '16 / 11'}
                />
              </View>
              <Text variant="displayLg" accessibilityRole="header">
                {home.data.data.hero.title}
              </Text>
              <Text variant="accentItalic" tone="inkMuted">
                {home.data.data.hero.subtitle}
              </Text>
              <RatingSummary rating={home.data.data.rating} enabled={!!settings?.settings.ratingLine.on} />
            </>
          ) : home.isError ? (
            <Banner
              tone="danger"
              title={t('error.title')}
              action={
                <Button variant="secondary" size="sm" onPress={() => home.refetch()}>
                  {t('error.retry')}
                </Button>
              }
            >
              {t('error.body')}
            </Banner>
          ) : (
            <Skeleton lines={3} />
          )}
          {/* Booking and browsing never wait on a failed campaign load; while loading, the skeleton stands in (Main loading). */}
          {home.data || home.isError ? (
          <View style={styles.actions}>
            <Button size="lg" fullWidth onPress={() => router.push('/book/service')}>
              {t('home.book')}
            </Button>
            <Button variant="secondary" fullWidth onPress={() => router.push('/treatments')}>
              {t('home.explore')}
            </Button>
          </View>
          ) : null}
        </View>
      )}

      {offers.map((offer) => (
        <OfferCard
          key={offer.id}
          offer={offer}
          timeZone={zone}
          serverNow={serverNow}
          onOpen={() => router.push({ pathname: '/offers/[id]', params: { id: offer.id } })}
          onTerms={() => router.push({ pathname: '/offers/[id]/terms', params: { id: offer.id } })}
        />
      ))}

      {!signedIn && concerns.length ? (
        <View style={styles.section}>
          <Text variant="titleMd" accessibilityRole="header">
            {t('home.workOn')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsBleed} contentContainerStyle={styles.chips}>
            {concerns.map((c) => (
              <Chip key={c.id} onPress={() => router.push(`/treatments/list?concern=${c.id}` as Href)}>
                {c.name}
              </Chip>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space['2'] },
  headerActions: { flexDirection: 'row', gap: space['1'] },
  care: { flexDirection: 'row', alignItems: 'center', gap: space['3'], paddingVertical: space['3'], paddingHorizontal: space['4'], borderRadius: radius.md },
  careText: { flex: 1 },
  last: { gap: space['2'] },
  prepay: { gap: space['3'] },
  prepayText: { gap: space['1'] },
  prepayLine: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  hero: { gap: space['4'] },
  heroPhoto: { borderRadius: radius.xl, overflow: 'hidden' },
  actions: { gap: space['2'] },
  // HOM-01: the Screen's 20 gap is the only space above "What would you like to work on?" (R4-ENT-2).
  section: { gap: space['3'] },
  // One scrolling row that runs to the screen edges (Main board).
  chipsBleed: { marginHorizontal: -space['5'] },
  chips: { flexDirection: 'row', gap: space['2'], paddingHorizontal: space['5'] },
});

/**
 * HOM-02 `prepay` (NANO-16): unbooked = an unused deposit and no booking confirmed on BKG-09 since it was paid
 * (`useBookedDeposit`) → "You've paid a $50 deposit" → BKG-08; pending = an e-Transfer waiting for the clinic → PAY-11.
 * Nothing while prepay is off or status is loading, so today's Home is unchanged.
 */
function usePrepayCard() {
  const router = useRouter();
  const { on, plan, status, sample } = usePrepay();
  const booked = useBookedDeposit(on);
  const s = status.data;
  if (!on || !s) return null;
  if (plan === 'paid' && s.deposit?.status === 'unused' && booked.data !== undefined && booked.data !== s.deposit.id) {
    return (
      <Card>
        <View style={styles.prepay}>
          <View style={styles.prepayText}>
            <Text variant="headline">{t('home.prepay.paid', { amount: money(s.deposit.amountCAD) })}</Text>
            <View style={styles.prepayLine}>
              <Text variant="body" tone="inkMuted" style={styles.careText}>
                {t('home.prepay.pick')}
              </Text>
              {sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
            </View>
          </View>
          <Button iconAfter="arrow-square-out" fullWidth onPress={() => router.push('/book/fresha')}>
            {t('pay.deposit.paid.book')}
          </Button>
        </View>
      </Card>
    );
  }
  if (plan === 'pending' && s.etransfer) {
    return (
      <ListGroup>
        <ListRow
          icon="hourglass-medium"
          title={t('fresha.pay.pending')}
          subtitle={t('home.prepay.pendingSub', { reference: s.etransfer.reference, amount: moneyExact(s.etransfer.amountCAD) })}
          onPress={() => router.push('/pay/etransfer/status')}
        />
      </ListGroup>
    );
  }
  return null;
}

/** HOM-02 offline: when the visits shown were last loaded ("Last updated today, 9:41 am."). */
function signedInOffline(savedAt: string | undefined, zone: string, now = new Date()): string {
  if (!savedAt) return t('home.offlineChanges');
  return t('home.offlineSignedIn', { when: savedAtLabel(savedAt, zone, now.getTime()) });
}

/**
 * HOM-02: the next visit when Fresha shares bookings; otherwise "Your bookings are in Fresha" (open-items E2).
 * Nothing is shown until the visits answer arrives, so Home never implies there is no booking. Offline, the pass is
 * the compact one (HOM-02 offline).
 */
function NextVisit({ zone, compact, eyebrow, catalog }: { zone: string; compact: boolean; eyebrow: string; catalog: Catalog | undefined }) {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const address = useSettings().data?.data.clinic.address ?? t('pass.location');
  const visits = useVisits().data?.data;
  const now = useNow();
  if (!visits) return null;
  if (visits.sync === 'not_connected') return <NotSynced freshaUrl={visits.freshaUrl} />;
  // NG-BV-8: checked against the clock, like VIS-01.
  const next = byClock(visits, now).upcoming[0];
  if (!next) return null;
  const open = () => router.push(`/visits/${next.id}` as Href);
  // HOM-02 care reminder: the steps before this visit, from the treatment's care plan (same count as VIS-02).
  const care = careBeforeCount(catalog?.services.find((s) => s.id === next.serviceId)?.care ?? []);
  const careLabel = care === 1 ? t('home.careBeforeOne') : t('home.careBefore', { count: care });
  return (
    <>
      <AppointmentPass
        service={next.serviceName}
        date={clinicDay(next.startsAt, zone)}
        time={clinicTime(next.startsAt, zone)}
        provider={next.professional}
        status={next.status}
        eyebrow={eyebrow}
        compact={compact}
        onAddToCalendar={async () => {
          const result = await addVisitToCalendar(next, address);
          if (result !== 'opened') toast({ tone: 'warning', message: t(result === 'denied' ? 'cal.denied' : 'cal.unavailable') });
        }}
        onManage={open}
        // Offline the compact pass is itself the link to VIS-02 (HOM-02 offline).
        onPress={open}
      />
      {care > 0 ? (
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={careLabel}
          onPress={() => router.push({ pathname: '/care/[visitId]', params: { visitId: next.id, back: t('tab.home') } })}
          android_ripple={{ color: colors.surfacePressed }}
          style={({ pressed }) => [styles.care, { backgroundColor: pressed && Platform.OS !== 'android' ? colors.surfacePressed : colors.surfaceTint }]}
        >
          <Icon name="calendar-check" size={20} tone="onTint" />
          <Text variant="body" strong tone="onTint" style={styles.careText}>
            {careLabel}
          </Text>
          <Icon name="caret-right" size={20} tone="onTint" />
        </FocusPressable>
      ) : null}
    </>
  );
}

/**
 * HOM-03 "Last visit": the latest finished visit and Book again (hand-off: BKG-12 with the treatment, which adds it
 * only while it is live; in-app: BKG-01 with it). The board's "Next session usually due in…" line needs a rebook
 * interval the catalogue doesn't have, so it is left out (docs/deviations.md).
 */
function LastVisit({ visit, zone, mode, catalog }: { visit: Visit; zone: string; mode: 'handoff' | 'inapp'; catalog: Catalog | undefined }) {
  const router = useRouter();
  const service = bookableService(catalog, visit.serviceId);
  return (
    <Card>
      <View style={styles.last}>
        <Text variant="overline" tone="inkMuted">
          {t('home.lastVisit')}
        </Text>
        <Text variant="headline">{`${visit.serviceName}, ${clinicDate(visit.startsAt, zone)}`}</Text>
        {service ? (
          <Button
            icon="calendar-plus"
            iconAfter={mode === 'handoff' ? 'arrow-square-out' : undefined}
            fullWidth
            onPress={() => router.push({ pathname: mode === 'handoff' ? '/book/how-it-works' : '/book/service', params: { service: service.id } })}
          >
            {t('visit.bookAgain')}
          </Button>
        ) : null}
      </View>
    </Card>
  );
}

/** HOM-02 "Your value": server balances only (DISC 11), at most three rows; nothing while loading or when empty. */
function YourValue() {
  const router = useRouter();
  const rows = valueRows(useWallet().data?.data.instruments ?? []);
  if (!rows.length) return null;
  return (
    <ListGroup header={t('home.yourValue')}>
      {rows.map(({ i, value }) => (
        <ListRow
          key={i.id}
          icon={i.kind === 'package' ? 'package' : i.kind === 'gift_card' ? 'gift' : 'wallet'}
          // HOM-02: "Laser package" / "Underarms, 6 sessions" / "3 left"; "Gift card" (R4-ENT-3).
          title={i.kind === 'package' ? t('wal.packageTitle', { name: packageParts(i.label).short }) : i.kind === 'credit' ? t('wal.credit') : i.kind === 'gift_card' ? t('home.giftCard') : i.label}
          subtitle={i.kind === 'package' && i.sessions ? [packageParts(i.label).detail, t('home.sessions', { n: i.sessions.total, count: i.sessions.total })].filter(Boolean).join(', ') : undefined}
          value={value}
          onPress={() =>
            router.push(
              i.kind === 'package' ? (`/wallet/packages/${i.id}` as Href) : i.kind === 'gift_card' ? (`/wallet/gift-cards/${i.id}` as Href) : { pathname: '/wallet/credit', params: { id: i.id } },
            )
          }
        />
      ))}
    </ListGroup>
  );
}

/** Usable value you own: packages with sessions left, then gift cards and clinic credit with a confirmed balance. */
function valueRows(instruments: Instrument[]): { i: Instrument; value: string }[] {
  const mine = instruments.filter((i) => i.role === 'owner' && i.status === 'active');
  const packages = mine.filter((i) => i.kind === 'package' && (i.sessions?.remaining ?? 0) > 0).map((i) => ({ i, value: t('home.left', { n: i.sessions!.remaining }) }));
  const balances = mine.filter((i) => (i.kind === 'gift_card' || i.kind === 'credit') && (i.balanceCents ?? 0) > 0).map((i) => ({ i, value: cents(i.balanceCents!) }));
  return [...packages, ...balances].slice(0, 3);
}

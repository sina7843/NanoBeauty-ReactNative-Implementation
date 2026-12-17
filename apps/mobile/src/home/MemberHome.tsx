import type { Catalog, HomeContent, Instrument, PrepayStatus, SettingsBootstrap, Visit } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { NotSynced } from '../booking/NotSynced';
import { bookableService } from '../booking/summary';
import { addVisitToCalendar, byClock, careBeforeCount, useVisits } from '../booking/visits';
import { AppointmentPass, Button, Card, Icon, ListGroup, ListRow, Text, useToast, type IconName } from '../components';
import { FocusPressable, pressFeedback } from '../components/press';
import { directionsUrl, hoursLabel } from '../content/clinic';
import { useCatalog } from '../content/queries';
import { t } from '../i18n';
import { clinicDate, clinicDay, clinicTime, money, moneyExact, savedAtLabel } from '../i18n/format';
import { useNow } from '../lib/useNow';
import { packageParts } from '../payments/InstrumentView';
import { cents, useWallet } from '../payments/queries';
import { useBookedDeposit, usePrepay } from '../payments/prepay';
import { useTheme } from '../theme/ThemeProvider';
import { HomeOffers, PopularRail, useHomeOffers } from './shared';

type HomeQuery = { data?: { data: HomeContent; savedAt?: string } };

/** Hour of the day in the clinic's time zone (HOM-02 "Good morning" is clinic time, HOME-SPEC §2). */
export function clinicHour(now: number, timeZone: string): number {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(new Date(now)));
}
/** NF-83 (D-QA-78): true on an account's first Home, false from the second visit on (flag per customer, on this device). */
function useFirstHomeVisit(customerId: string | undefined) {
  const [first, setFirst] = useState(false);
  useEffect(() => {
    if (!customerId) return;
    const key = `nb.homeSeen.${customerId}`;
    AsyncStorage.getItem(key)
      .then((v) => {
        if (v) return;
        setFirst(true);
        return AsyncStorage.setItem(key, '1');
      })
      .catch(() => undefined);
  }, [customerId]);
  return first;
}
const greetingKey = (hour: number) => (hour < 12 ? 'home.goodMorning' : hour < 18 ? 'home.goodAfternoon' : 'home.goodEvening');

/**
 * HOM-02 signed-in home (HOME-SPEC §2; covers the old HOM-03): greeting, the paid card or pending e-Transfer row, the
 * next visit, Last visit (never next to an unused payment, D-QA-65), quick actions, Your value, offers, Popular
 * treatments and the clinic list. Nothing personal is shown that the server hasn't provided.
 */
export function MemberHome({ home, bootstrap, online, offlineBanner }: { home: HomeQuery; bootstrap: SettingsBootstrap | undefined; online: boolean | null; offlineBanner: ReactNode }) {
  const { me } = useAuth();
  const catalog = useCatalog().data?.data;
  const zone = bootstrap?.clinic.timezone ?? 'America/Vancouver';
  const mode = bootstrap?.settings.bookingMode ?? 'handoff';
  const h = home.data?.data;
  const { offers, serverNow } = useHomeOffers(h, home.data?.savedAt);
  const visits = useVisits().data?.data;
  const now = useNow();
  const clocked = visits ? byClock(visits, now) : undefined;
  const upcoming = !!visits && visits.sync !== 'not_connected' && !!clocked?.upcoming.length;
  const prepay = usePrepay();
  const status = prepay.on ? prepay.status.data : undefined;
  // D-QA-65: a paid, unused prepayment hides "Last visit / Book again", so nobody pays twice.
  const unusedPayment = status?.deposit?.status === 'unused';
  const lastVisit =
    visits && clocked && visits.sync !== 'not_connected' && !clocked.upcoming.length && !unusedPayment ? clocked.past.find((v) => v.status === 'completed') : undefined;
  const paid = <PaidCard status={status} gate={prepay.gate} />;
  const on = (key: 'offers' | 'featured' | 'results') => (h?.sections ? h.sections[key] : key !== 'results');
  const resultsTile = h?.ways ? h.ways.resultsTile : on('results');
  const name = me?.customer.firstName;
  const firstVisit = useFirstHomeVisit(me?.customer.id);

  return (
    <>
      {name ? (
        <Text variant="displayMd" accessibilityRole="header">
          {upcoming ? t(greetingKey(clinicHour(now, zone)), { name }) : t(firstVisit ? 'home.welcome' : 'home.welcomeBack', { name })}
        </Text>
      ) : null}
      {offlineBanner}
      {/* The paid card / pending row sits above every other card; any visit pass below goes compact. */}
      {paid}
      <NextVisit
        zone={zone}
        compact={online === false || status?.state === 'etransfer_pending'}
        eyebrow={mode === 'inapp' ? t('pass.nextVisit') : t('pass.fresha')}
        catalog={catalog}
        address={bootstrap?.clinic.address}
      />
      {lastVisit ? <LastVisit visit={lastVisit} zone={zone} mode={mode} catalog={catalog} /> : null}
      <QuickActions results={resultsTile} />
      <YourValue />
      {on('offers') ? <HomeOffers offers={offers} serverNow={serverNow} zone={zone} titled={false} /> : null}
      {h && on('featured') ? <PopularRail featured={h.featured} catalog={catalog} serverNow={serverNow} /> : null}
      {bootstrap ? <ClinicList bootstrap={bootstrap} /> : null}
    </>
  );
}

/**
 * HOM-02 paid card (brand) for an unused prepayment with no booking confirmed on BKG-09 since it was paid, per `plan`;
 * or the "e-Transfer on its way" row → PAY-11. Nothing while prepay is off or status is loading.
 */
function PaidCard({ status, gate }: { status: PrepayStatus | undefined; gate: 'confirm' | 'none' }) {
  const router = useRouter();
  const booked = useBookedDeposit(!!status);
  const d = status?.deposit;
  if (status?.state === 'etransfer_pending' && status.etransfer) {
    const e = status.etransfer;
    const line =
      (e.plan ?? 'deposit') === 'deposit'
        ? t('home.prepay.pendingSub', { reference: e.reference, amount: moneyExact(e.amountCAD) })
        : t('hom.pending.subPayment', { reference: e.reference, amount: moneyExact(e.amountCAD) });
    return (
      <ListGroup>
        <ListRow
          icon="hourglass-medium"
          title={t('hom.pending.title')}
          subtitle={gate === 'none' ? t('hom.pending.bookNow', { line }) : line}
          onPress={() => router.push('/pay/etransfer/status')}
        />
      </ListGroup>
    );
  }
  if (!d || d.status !== 'unused' || booked.data === undefined || booked.data === d.id) return null;
  const plan = d.plan ?? 'deposit';
  const provider = d.methodLabel ?? (d.method === 'affirm' ? t('pay.method.affirm') : t('pay.method.klarna'));
  const line = t('hom.paid.line', { treatment: d.serviceLabel ?? '', amount: moneyExact(d.amountCAD) });
  const copy: Record<typeof plan, { icon: IconName; eyebrow: string; title: string; sub: string }> = {
    deposit: { icon: 'check-circle', eyebrow: t('hom.paid.deposit.eyebrow'), title: t('hom.paid.deposit.title', { amount: money(d.amountCAD) }), sub: t('hom.paid.deposit.sub') },
    full: { icon: 'seal-check', eyebrow: t('hom.paid.full.eyebrow'), title: d.serviceLabel ? line : moneyExact(d.amountCAD), sub: t('hom.paid.full.sub') },
    financed: { icon: 'calendar-check', eyebrow: t('hom.paid.financed.eyebrow', { provider }), title: d.serviceLabel ? line : moneyExact(d.amountCAD), sub: t('hom.paid.financed.sub', { provider }) },
  };
  const c = copy[plan];
  return (
    <Card tone="brand">
      <View style={styles.paid}>
        <View style={styles.paidRow} accessible accessibilityLabel={`${c.eyebrow}. ${c.title}. ${c.sub}`}>
          <Icon name={c.icon} size={24} tone="onBrand" />
          <View style={styles.flex}>
            <Text variant="overline" tone="onBrand">
              {c.eyebrow}
            </Text>
            <Text variant="headline" tone="onBrand">
              {c.title}
            </Text>
            <Text variant="body" tone="onBrand">
              {c.sub}
            </Text>
          </View>
        </View>
        <Button variant="secondary" iconAfter="arrow-square-out" fullWidth onPress={() => router.push('/book/fresha')}>
          {t('hom.paid.pick')}
        </Button>
      </View>
    </Card>
  );
}

/** HOM-02 offline: when the visits shown were last loaded ("Last updated today, 9:41 am."). */
export function signedInOffline(savedAt: string | undefined, zone: string, now = new Date()): string {
  if (!savedAt) return t('home.offlineChanges');
  return t('home.offlineSignedIn', { when: savedAtLabel(savedAt, zone, now.getTime()) });
}

/**
 * The next visit when Fresha shares bookings, with the clinic address; otherwise "Your bookings are in Fresha"
 * (open-items E2). Nothing until the visits answer arrives, so Home never implies there is no booking.
 */
function NextVisit({ zone, compact, eyebrow, catalog, address }: { zone: string; compact: boolean; eyebrow: string; catalog: Catalog | undefined; address: string | undefined }) {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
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
        location={address}
        compact={compact}
        onAddToCalendar={async () => {
          const result = await addVisitToCalendar(next, address ?? t('pass.location'));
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
          <Text variant="body" strong tone="onTint" style={styles.flex}>
            {careLabel}
          </Text>
          <Icon name="caret-right" size={20} tone="onTint" />
        </FocusPressable>
      ) : null}
    </>
  );
}

/**
 * "Last visit": the latest finished visit and Book again (hand-off: BKG-12 with the treatment, which adds it only
 * while it is live; in-app: BKG-01 with it). The board's "Next session usually due in…" line needs a rebook interval
 * the catalogue doesn't have, so it is left out (docs/deviations.md).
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

/** Book, Prices, Results (while the Results section is on and pairs are shown) or Gift card, Help. */
function QuickActions({ results }: { results: boolean }) {
  // NF-73: a 2×2 grid at 150 %+ text, so labels ("Prices", "Results") don't break mid-word.
  const grid = useWindowDimensions().fontScale >= 1.5;
  const router = useRouter();
  const { colors } = useTheme();
  const items: { icon: IconName; label: string; href: Href }[] = [
    { icon: 'calendar-plus', label: t('hom.quick.book'), href: '/book/service' },
    { icon: 'receipt', label: t('hom.quick.prices'), href: '/prices' as Href },
    results ? { icon: 'eye', label: t('hom.quick.results'), href: '/results' as Href } : { icon: 'gift', label: t('hom.quick.gift'), href: '/wallet/gift/design' as Href },
    { icon: 'chat-circle', label: t('hom.quick.help'), href: '/support' as Href },
  ];
  return (
    <View style={[styles.quick, grid && styles.quickGrid]}>
      {items.map((q) => (
        <FocusPressable
          key={q.label}
          accessibilityRole="button"
          accessibilityLabel={q.label}
          onPress={() => router.push(q.href)}
          {...pressFeedback(grid ? styles.qaGrid : styles.qa, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
        >
          <View style={[styles.ring, { backgroundColor: colors.surfaceTint }]}>
            <Icon name={q.icon} size={24} tone="onTint" />
          </View>
          <Text variant="caption" strong style={styles.center}>
            {q.label}
          </Text>
        </FocusPressable>
      ))}
    </View>
  );
}

/** "Your value": server balances only (DISC 11), at most three rows; rows at zero and the empty group are hidden. */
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

/** HOM-02 "Clinic": the address (→ maps), Call the clinic with the hours, Booking policy · No cancellation fees (→ ACC-11). */
function ClinicList({ bootstrap }: { bootstrap: SettingsBootstrap }) {
  const router = useRouter();
  const clinic = bootstrap.clinic;
  const digits = clinic.phone?.replace(/[^\d+]/g, '');
  return (
    <ListGroup header={t('hom.clinic')}>
      <ListRow icon="storefront" title={clinic.address} subtitle={clinic.parking ?? undefined} onPress={() => Linking.openURL(directionsUrl(clinic)).catch(() => undefined)} />
      {digits ? (
        <ListRow
          icon="phone"
          title={t('hom.callClinic')}
          subtitle={hoursLabel(bootstrap.settings.clinicHours ?? null, ` ${t('hours.to')} `) ?? undefined}
          onPress={() => Linking.openURL(`tel:${digits}`).catch(() => undefined)}
        />
      ) : null}
      <ListRow icon="shield-check" title={t('hom.bookingPolicy')} subtitle={t('hom.policySub')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'booking' } })} />
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space['1'] },
  paid: { gap: 14 },
  paidRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3'] },
  care: { flexDirection: 'row', alignItems: 'center', gap: space['3'], paddingVertical: space['3'], paddingHorizontal: space['4'], borderRadius: radius.md },
  last: { gap: space['2'] },
  quick: { flexDirection: 'row', justifyContent: 'space-between' },
  quickGrid: { flexWrap: 'wrap', rowGap: space['4'] },
  qaGrid: { width: '50%', alignItems: 'center', gap: 6, borderRadius: radius.md },
  qa: { width: 72, alignItems: 'center', gap: 6, borderRadius: radius.md },
  ring: { width: 56, height: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});

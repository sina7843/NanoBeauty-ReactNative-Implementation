import { handoffResponseSchema, prepayStatusSchema, type VisitsResponse } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Badge, Banner, Button, ListGroup, ListRow, Screen, Skeleton, Text } from '../../components';
import type { Cached } from '../../content/cache';
import { ApiError } from '../../api/client';
import { basket, useBasket } from '../../booking/basket';
import { summarize } from '../../booking/summary';
import { savePendingHandoff } from '../../booking/pendingHandoff';
import { openAndWaitForReturn } from '../../platform/browser';
import { newIdempotencyKey } from '../../booking/visits';
import { useCatalog } from '../../content/queries';
import { t } from '../../i18n';
import { money, moneyExact } from '../../i18n/format';
import { PREPAY_STATUS_KEY, payDepositHref, usePrepay } from '../../payments/prepay';
import { useModalClose } from '../../navigation/modalClose';
import { analytics } from '../../lib/analytics';
import { useIsOnline } from '../../lib/network';
import { settingsQueryKey, useSettings } from '../../settings/useSettings';

/**
 * `/book/fresha` — BKG-08, the hand-off boundary (BOOK 15). Fresha opens in the system in-app browser (not a
 * WebView we control); nothing is booked by this screen, and coming back proves nothing (BKG-09 checks).
 * NANO-16 `pay` states (D-QA-44, a UX gate only): paid / pending (gate `none`) / notpaid from GET /v1/prepay/status;
 * notpaid never opens Fresha, and a 409 PREPAY_REQUIRED from the hand-off switches to it. Prepay off = today's screen.
 */
export default function FreshaHandoff() {
  const { status } = useAuth();
  const close = useModalClose();
  return (
    <>
      {/* R4-BKG-4: pushed inside the booking modal the back reads "Back". */}
      <Stack.Screen options={{ title: t('bkg.title'), headerBackTitle: t('common.back'), ...close }} />
      {status === 'signedIn' ? (
        <Handoff />
      ) : (
        <Screen topInset={false}>
          <SignInGate title={t('fresha.title')} body={t('fresha.signInBody')}>
            {null}
          </SignInGate>
        </Screen>
      )}
    </>
  );
}

function Handoff() {
  const router = useRouter();
  const online = useIsOnline();
  const { session } = useAuth();
  const items = useBasket();
  const catalogQuery = useCatalog();
  const catalog = catalogQuery.data?.data;
  const phone = useSettings().data?.data.clinic.phone ?? null;
  // One key per visit to this screen: a double tap or a retry after a lost response reuses the same hand-off.
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  // BV-5: when Visits already knows the clinic has no Fresha link, say so up front instead of after a tap.
  const knownUrl = useQueryClient().getQueryData<Cached<VisitsResponse>>(['visits'])?.data.freshaUrl;
  const [problem, setProblem] = useState<'failed' | 'notConfigured' | 'removed' | null>(knownUrl === null ? 'notConfigured' : null);
  const prepay = usePrepay();
  const queryClient = useQueryClient();
  // The server's gate said no (409 PREPAY_REQUIRED) even if the cached status looked paid: stay on notpaid.
  const [refused, setRefused] = useState(false);
  // NF-41: "12D HIFU · lower face", the treatment plus its areas as the BKG-01 basket reads.
  const names = items
    .map((i) => {
      const name = catalog?.services.find((s) => s.id === i.serviceId)?.name;
      return name && i.areas?.names.length ? `${name} · ${i.areas.names.join(', ')}` : name;
    })
    .filter(Boolean)
    .join(', ');

  /** NG-BV-1: only live lines are posted; anything else leaves the basket. Laser without areas goes to BKG-10 first. */
  function bookable() {
    if (!catalog) return items;
    const { lines, needsAreas } = summarize(items, catalog, null);
    const live = lines.map((l) => l.key);
    basket.keepOnly(live);
    if (needsAreas) {
      router.push({ pathname: '/book/areas', params: { service: needsAreas.id } });
      return null;
    }
    return items.filter((i) => live.includes(i.serviceId));
  }

  async function go() {
    const posted = bookable();
    if (!posted) return;
    setBusy(true);
    setProblem(null);
    try {
      const res = await session.authed('/v1/bookings/handoffs', {
        method: 'POST',
        body: { items: posted.map((i) => (i.areas ? { serviceId: i.serviceId, areas: i.areas } : { serviceId: i.serviceId })), idempotencyKey },
      });
      const handoff = handoffResponseSchema.parse(res.body);
      if (!handoff.url) {
        setProblem('notConfigured');
        return;
      }
      // Saved before leaving: if the app is killed while Fresha is open, the next launch resumes the check.
      await savePendingHandoff({ id: handoff.id, openedAt: Date.now() });
      analytics.track('handoff_opened', { service_ids: items.map((i) => i.serviceId).join(','), first_time: false });
      await openAndWaitForReturn(handoff.url);
      router.replace({ pathname: '/book/fresha-return', params: { handoff: handoff.id } });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PREPAY_REQUIRED') {
        // Nothing was opened. Re-read status: an e-Transfer still waiting for the clinic goes to PAY-11, else pay first.
        const fresh = await queryClient.fetchQuery({
          queryKey: PREPAY_STATUS_KEY,
          queryFn: async () => prepayStatusSchema.parse((await session.authed('/v1/prepay/status')).body),
          staleTime: 0,
        }).catch(() => null);
        // NF-71: the cached settings may still say prepay is off; re-read them so every screen agrees.
        void queryClient.invalidateQueries({ queryKey: settingsQueryKey });
        if (fresh?.state === 'etransfer_pending') router.replace('/pay/etransfer/status');
        else setRefused(true);
        return;
      }
      if (e instanceof ApiError && e.code === 'conflict') {
        // A treatment stopped being bookable since the catalogue loaded: take it out and say so (never a generic error).
        const fresh = (await catalogQuery.refetch()).data?.data;
        if (fresh) basket.keepOnly(fresh.services.filter((s) => s.status === 'live').map((s) => s.id));
        setProblem('removed');
        return;
      }
      setProblem('failed'); // nothing was opened; the same key makes a retry safe
    } finally {
      setBusy(false);
    }
  }

  const digits = phone?.replace(/[^\d+]/g, '');
  const call = digits ? (
    <Button variant="tertiary" icon="phone" fullWidth onPress={() => Linking.openURL(`tel:${digits}`).catch(() => undefined)}>
      {t('fresha.call')}
    </Button>
  ) : null;
  const banners = (
    <>
      {online === false ? (
        <Banner tone="offline" title={t('offline.title')}>
          {t('offline.banner')}
        </Banner>
      ) : null}
      {problem === 'notConfigured' ? (
        // NG-BV-14: the notice doesn't repeat the heading and only says "call" when there is a Call button.
        <Banner
          tone="info"
          title={t('fresha.notConfigured.title')}
          action={
            digits ? undefined : (
              <Button variant="secondary" size="sm" onPress={() => router.push('/support/ask')}>
                {t('sup.askClinic')}
              </Button>
            )
          }
        >
          {digits ? t('fresha.notConfigured.call') : t('fresha.notConfigured.ask')}
        </Banner>
      ) : null}
      {problem === 'removed' ? (
        <Banner tone="warning" title={t('fresha.removed.title')}>
          {t('fresha.removed.body')}
        </Banner>
      ) : null}
      {problem === 'failed' ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
    </>
  );

  // NF-71: a 409 PREPAY_REQUIRED shows notpaid even while the cached settings still say prepay is off.
  if (prepay.on || refused) {
    if (!prepay.ready && !refused) {
      return (
        <Screen topInset={false}>
          <Skeleton lines={4} media={false} />
        </Screen>
      );
    }
    const { plan, status } = prepay;
    // An e-Transfer waiting with gate `confirm` can't open Fresha: its status screen explains (BKG-08 pending is gate `none` only).
    if (!refused && plan === 'pending' && prepay.gate !== 'none') return <Redirect href="/pay/etransfer/status" />;
    if (refused || plan !== 'off') {
      const pay = refused ? 'notpaid' : plan === 'paid' ? 'paid' : plan === 'pending' ? 'pending' : 'notpaid';
      const deposit = status.data?.deposit;
      const amount = deposit?.amountCAD ?? prepay.amountCAD;
      // NF-01: a full or financed prepayment reads as a payment (PAY-05 / WAL-14 wording), not a deposit.
      const paidPlan = deposit?.plan ?? 'deposit';
      return (
        <Screen
          topInset={false}
          footer={
            <View style={styles.actions}>
              {pay === 'notpaid' ? (
                <Button size="lg" fullWidth onPress={() => router.push(payDepositHref())}>
                  {t('fresha.pay.button', { amount: money(amount) })}
                </Button>
              ) : (
                <Button size="lg" fullWidth iconAfter="arrow-square-out" loading={busy} disabled={online === false || problem === 'notConfigured'} onPress={go}>
                  {t('fresha.continue')}
                </Button>
              )}
              {call}
            </View>
          }
        >
          <Text variant="titleLg" accessibilityRole="header">
            {t('fresha.title')}
          </Text>
          {pay === 'paid' ? <Banner tone="success" title={t(paidPlan === 'full' ? 'fresha.pay.paid.full' : paidPlan === 'financed' ? 'fresha.pay.paid.financed' : 'fresha.pay.paid', { amount: moneyExact(amount) })} /> : null}
          {pay === 'pending' ? <Banner tone="info" title={t('fresha.pay.pending')} /> : null}
          {pay === 'notpaid' ? (
            <Banner tone="warning" title={t('fresha.pay.notpaid.title')}>
              {t('fresha.pay.notpaid.body', { amount: money(amount) })}
            </Banner>
          ) : null}
          {banners}
          <ListGroup header={t('fresha.carry')}>
            {names ? <ListRow icon="check" title={t('fresha.carry.treatment')} subtitle={names} chevron={false} /> : null}
            <ListRow icon="check" title={t('fresha.carry.contact')} subtitle={t('fresha.carry.contactSub')} chevron={false} />
            {pay === 'paid' ? (
              paidPlan === 'deposit' ? (
                <ListRow icon="wallet" title={t('fresha.pay.wallet')} subtitle={t('fresha.pay.walletSub', { amount: moneyExact(amount) })} chevron={false} />
              ) : (
                <ListRow icon="wallet" title={t('fresha.pay.walletPayment')} subtitle={t('fresha.pay.walletPaymentSub', { amount: moneyExact(amount) })} chevron={false} />
              )
            ) : pay === 'pending' ? (
              <ListRow
                icon="hourglass-medium"
                title={status.data?.etransfer ? t('fresha.pay.etransfer', { reference: status.data.etransfer.reference }) : t('pay.method.etransfer')}
                subtitle={t('pay.ets.wait.title')}
                chevron={false}
              />
            ) : (
              <ListRow icon="info" title={t('fresha.pay.time')} subtitle={t('fresha.pay.timeSub')} chevron={false} />
            )}
          </ListGroup>
          <ListGroup header={t('fresha.expect')}>
            <ListRow icon="arrow-square-out" title={t('fresha.expect.opens')} subtitle={t('fresha.expect.opensSub')} chevron={false} />
            {pay !== 'notpaid' ? <ListRow icon="shield-check" title={t('fresha.pay.skip')} subtitle={pay === 'pending' ? t('fresha.pay.skipPending') : t('fresha.pay.skipSub')} chevron={false} /> : null}
            <ListRow icon="calendar-check" title={t('fresha.expect.back')} subtitle={t('fresha.expect.backSub')} chevron={false} />
          </ListGroup>
          <Badge tone="sample">{pay === 'notpaid' ? t('fresha.assumption') : t('fresha.pay.depends')}</Badge>
        </Screen>
      );
    }
  }

  return (
    <Screen
      topInset={false}
      footer={
        <View style={styles.actions}>
          <Button size="lg" fullWidth iconAfter="arrow-square-out" loading={busy} disabled={online === false || problem === 'notConfigured'} onPress={go}>
            {t('fresha.continue')}
          </Button>
          {call}
        </View>
      }
    >
      <Text variant="titleLg" accessibilityRole="header">
        {t('fresha.title')}
      </Text>
      <Text variant="body" tone="inkMuted">
        {t('fresha.body')}
      </Text>
      {banners}
      <ListGroup header={t('fresha.carry')}>
        {names ? <ListRow icon="check" title={t('fresha.carry.treatment')} subtitle={names} chevron={false} /> : null}
        <ListRow icon="check" title={t('fresha.carry.contact')} subtitle={t('fresha.carry.contactSub')} chevron={false} />
        <ListRow icon="info" title={t('fresha.carry.time')} subtitle={t('fresha.carry.timeSub')} chevron={false} />
      </ListGroup>
      <ListGroup header={t('fresha.expect')}>
        <ListRow icon="arrow-square-out" title={t('fresha.expect.opens')} subtitle={t('fresha.expect.opensSub')} chevron={false} />
        <ListRow icon="calendar-check" title={t('fresha.expect.back')} subtitle={t('fresha.expect.backSub')} chevron={false} />
      </ListGroup>
      {/* NF-70 (BKG-08 c05): the board's "Depends on Fresha settings" under What to expect. */}
      <Badge tone="sample">{t('fresha.pay.depends')}</Badge>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space['1'] },
});

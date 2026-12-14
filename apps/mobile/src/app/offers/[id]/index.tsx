import type { Offer, OfferResponse } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, EmptyState, Icon, ListGroup, ListRow, OfferCard, PhotoFrame, Reveal, RichText, Screen, Skeleton, Text, TextLink } from '../../../components';
import { ContentGate } from '../../../content/ContentGate';
import { imageFor } from '../../../content/images';
import { effectiveState, useServerNow } from '../../../content/offerClock';
import { useOffer } from '../../../content/queries';
import { t } from '../../../i18n';
import { clinicDate, clinicDateAtTime, clinicDateTime, money } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { analytics } from '../../../lib/analytics';
import { resolveLink } from '../../../navigation/links';

/** `/offers/[id]` — OFR-01 (live, upcoming, paused, returning-audience) and OFR-04 (ended → safe destination). */
export default function OfferScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useOffer(id);
  const serverNow = useServerNow(query.data?.data.serverTime, query.data?.savedAt);
  // NG-FE-other e: an offer that ends while open on the device asks the server once more, so OFR-04 can show the
  // current offer (the server lists alternatives only for an ended offer).
  const asked = useRef(false);
  const data = query.data?.data;
  const endedHere = !!data && data.offer.state !== 'expired' && effectiveState(data.offer, serverNow) === 'expired' && !data.alternatives.length;
  useEffect(() => {
    if (!endedHere || asked.current) return;
    asked.current = true;
    void query.refetch();
  }, [endedHere, query]);
  return (
    <>
      <Stack.Screen options={{ title: '', headerBackTitle: t('tab.home') }} />
      <ContentGate query={query} skeleton={<Screen topInset={false}><Skeleton lines={3} /></Screen>}>
        {(data) => {
          const state = effectiveState(data.offer, serverNow);
          return state === 'expired' ? <Ended data={data} /> : <Live offer={data.offer} state={state} />;
        }}
      </ContentGate>
    </>
  );
}

function Live({ offer, state }: { offer: Offer; state: Offer['state'] }) {
  const router = useRouter();
  const settings = useSettings().data?.data;
  const zone = settings?.clinic.timezone ?? 'America/Vancouver';
  const mode = settings?.settings.bookingMode;
  const live = state === 'live';
  const openCta = () => {
    analytics.track('offer_tapped', { offer_id: offer.id, cta: 'primary' });
    router.push(resolveLink(offer.cta.href, mode) as Href);
  };
  useEffect(() => {
    analytics.track('offer_viewed', { offer_id: offer.id, placement: 'offer_page' });
  }, [offer.id]);
  return (
    <Screen
      topInset={false}
      // OFR-01: content gap 14, footer buttons 4 apart (R5-DS-7).
      gap={14}
      footer={
        <View style={styles.footer}>
          {live ? (
            <Button size="lg" fullWidth onPress={openCta}>
              {offer.cta.label}
            </Button>
          ) : (
            <Button size="lg" variant="secondary" fullWidth onPress={() => router.push(resolveLink(offer.fallback.href, mode) as Href)}>
              {offer.fallback.label}
            </Button>
          )}
          <Button variant="tertiary" fullWidth onPress={() => router.push({ pathname: '/promo', params: { offer: offer.id } })}>
            {t('offer.promo')}
          </Button>
        </View>
      }
    >
      {/* OFR-01 hero ratio by state (NG-FE-other d). */}
      <PhotoFrame source={imageFor(offer.photo)} alt={offer.title} ratio={heroRatio(state, offer.audience)} />
      <View style={styles.heading}>
        <View style={[styles.row, styles.between]}>
          <Text variant="overline" tone="primary">
            {offer.eyebrow}
          </Text>
          {offer.sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
        </View>
        <Text variant="titleLg" accessibilityRole="header">
          {offer.title}
        </Text>
        <View style={styles.when}>
          <Icon name="clock" size={16} />
          <Text variant="caption">
            {state === 'upcoming' ? t('offer.starts', { when: clinicDateTime(offer.startsAt, zone) }) : t('offer.ends', { when: clinicDateTime(offer.endsAt, zone) })}
          </Text>
        </View>
        {state === 'upcoming' ? (
          <Banner tone="info" title={t('offer.upcoming.title')}>
            {t('offer.upcoming.body', { when: clinicDateAtTime(offer.startsAt, zone) })}
          </Banner>
        ) : null}
        {state === 'paused' ? (
          <Banner tone="warning" title={t('offer.paused.title')}>
            {/* OFR-01 paused: "Packages are still available…" is only true when the offer targets packages. */}
            {offer.cta.href.startsWith('/wallet/buy-package') ? t('offer.paused.bodyPackages') : t('offer.paused.body')}
          </Banner>
        ) : null}
        {offer.audience === 'returning' ? (
          <Badge tone="info" icon="user-circle">
            {t('offer.returning')}
          </Badge>
        ) : null}
        {offer.body ? (
          <RichText variant="body" tone="inkMuted">
            {offer.body}
          </RichText>
        ) : null}
      </View>
      {state !== 'paused' && offer.eligible.length ? (
        <ListGroup header={t('offer.eligible')}>
          {offer.eligible.map((e) => (
            // FE-7: each eligible item opens the offer's own destination (e.g. WAL-07 packages) while it's live.
            <ListRow
              key={e.title}
              title={e.title}
              value={t('offer.wasNow', { was: money(e.was), now: money(e.now) })}
              chevron={live}
              onPress={live ? openCta : undefined}
            />
          ))}
        </ListGroup>
      ) : null}
      {/* PROMO 04: material terms one tap away, before any purchase. */}
      <TextLink onPress={() => router.push({ pathname: '/offers/[id]/terms', params: { id: offer.id } })}>{t('offer.terms')}</TextLink>
    </Screen>
  );
}

/** OFR-04 — never a dead end: what ended, a current offer if there is one, and a safe destination. */
function Ended({ data }: { data: OfferResponse }) {
  const router = useRouter();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const current = data.alternatives[0];
  const mode = useSettings().data?.data.settings.bookingMode;
  return (
    <Screen
      topInset={false}
      footer={
        <Button size="lg" fullWidth onPress={() => router.push(resolveLink(data.offer.fallback.href, mode) as Href)}>
          {data.offer.fallback.label}
        </Button>
      }
    >
      {/* MOT-06: the ended result reveals in place (opacity + 8 pt rise; Reduce Motion: fade only). */}
      <Reveal>
        <EmptyState icon="clock-counter-clockwise" title={t('offer.endedTitle')}>
          {t('offer.endedBody', { title: data.offer.title, date: clinicDate(data.offer.endsAt, zone) })}
        </EmptyState>
      </Reveal>
      {current ? (
        <OfferCard
          offer={{ ...current, eyebrow: t('offer.current') }}
          timeZone={zone}
          onOpen={() => router.replace({ pathname: '/offers/[id]', params: { id: current.id } })}
          onTerms={() => router.push({ pathname: '/offers/[id]/terms', params: { id: current.id } })}
        />
      ) : null}
    </Screen>
  );
}

/** OFR-01: live 16/9, upcoming 16/4.4, paused 16/6, returning-audience 16/7. */
function heroRatio(state: Offer['state'], audience: Offer['audience']): '16 / 4.4' | '16 / 6' | '16 / 7' | '16 / 9' {
  if (state === 'upcoming') return '16 / 4.4';
  if (state === 'paused') return '16 / 6';
  return audience === 'returning' ? '16 / 7' : '16 / 9';
}

const styles = StyleSheet.create({
  heading: { gap: space['2'] },
  between: { justifyContent: 'space-between' },
  when: { flexDirection: 'row', alignItems: 'center', gap: space['1'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space['2'], flexWrap: 'wrap' },
  footer: { gap: space['1'] },
});

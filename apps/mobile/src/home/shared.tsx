import type { Catalog, HomeContent, Offer } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, OfferCard, ServiceCard, Text } from '../components';
import { effectiveState, shownPrice, useServerNow } from '../content/offerClock';
import { t } from '../i18n';

/** A Home section: a serif title (with an optional tertiary link on the right) over its content, 12 apart. */
export function Section({ title, link, children }: { title: string; link?: { label: string; onPress: () => void }; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text variant="titleMd" accessibilityRole="header" style={styles.flex}>
          {title}
        </Text>
        {link ? (
          <Button variant="tertiary" size="sm" onPress={link.onPress}>
            {link.label}
          </Button>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A row that scrolls sideways to the screen edges (the Main / HOM-02 rails). */
export function Rail({ children, gap = space['3'] }: { children: ReactNode; gap?: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={[styles.rail, { gap }]}>
      {children}
    </ScrollView>
  );
}

/** Live offers by server time (PROMO 09); an ended one never sits on Home. */
export function useHomeOffers(home: HomeContent | undefined, savedAt: string | undefined) {
  const serverNow = useServerNow(home?.serverTime, savedAt);
  const offers = (home?.offers ?? []).map((o) => ({ ...o, state: effectiveState(o, serverNow) })).filter((o) => o.state !== 'expired');
  return { offers, serverNow };
}

export function HomeOffers({ offers, serverNow, zone, titled }: { offers: Offer[]; serverNow: number; zone: string; titled: boolean }) {
  const router = useRouter();
  if (!offers.length) return null;
  const cards = offers.map((offer) => (
    <OfferCard
      key={offer.id}
      offer={offer}
      timeZone={zone}
      serverNow={serverNow}
      onOpen={() => router.push({ pathname: '/offers/[id]', params: { id: offer.id } })}
      onTerms={() => router.push({ pathname: '/offers/[id]/terms', params: { id: offer.id } })}
    />
  ));
  // HOM-02 draws the offer card on its own; Main puts it under an "Offers" title.
  return titled ? <Section title={t('hom.offers')}>{cards}</Section> : <>{cards}</>;
}

/** "Popular treatments": 248-wide stacked ServiceCards with a 4/3 photo, and "See all" → TRT-01. */
export function PopularRail({ featured, catalog, serverNow }: { featured: HomeContent['featured']; catalog: Catalog | undefined; serverNow: number }) {
  const router = useRouter();
  if (!featured.length) return null;
  return (
    <Section title={t('hom.popular')} link={{ label: t('hom.seeAll'), onPress: () => router.push('/treatments' as Href) }}>
      <Rail>
        {featured.map((s) => (
          <View key={s.id} style={styles.card}>
            <ServiceCard
              name={s.name}
              category={catalog?.categories.find((c) => c.id === s.categoryId)?.name}
              duration={s.durationLabel}
              // R4-TRT-1: the promo only while its offer is live by server time.
              price={shownPrice(s, serverNow)}
              priceText={s.bookVia === 'contact' ? t('service.freeContact') : undefined}
              consultation={s.price.kind === 'consultation'}
              photo={s.photo}
              photoRatio="4 / 3"
              onPress={() => router.push({ pathname: '/treatments/[id]', params: { id: s.id } })}
            />
          </View>
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  section: { gap: space['3'] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: space['2'] },
  flex: { flex: 1 },
  bleed: { marginHorizontal: -space['5'] },
  rail: { flexDirection: 'row', paddingHorizontal: space['5'] },
  card: { width: 248 },
});

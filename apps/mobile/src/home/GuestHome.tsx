import type { HomeContent, HomeSectionKey, SettingsBootstrap } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Banner, Button, Card, Chip, Icon, ListGroup, ListRow, PhotoFrame, RatingSummary, Skeleton, Text, type IconName } from '../components';
import { FocusPressable, pressFeedback } from '../components/press';
import { directionsUrl } from '../content/clinic';
import { imageFor } from '../content/images';
import { useCatalog } from '../content/queries';
import { t } from '../i18n';
import { money, moneyExact } from '../i18n/format';
import { orList } from '../payments/prepay';
import { useTheme } from '../theme/ThemeProvider';
import { HomeOffers, PopularRail, Rail, Section, useHomeOffers } from './shared';

type HomeQuery = { data?: { data: HomeContent; savedAt?: string }; isError: boolean; refetch: () => unknown };

/**
 * HOM-01 guest home (`Main` board, HOME-SPEC §1): the sections in their fixed order, each from live data and left
 * out when off in STF-34 or empty. Loading shows a skeleton; offline the saved copy with the banner above.
 */
export function GuestHome({ home, bootstrap }: { home: HomeQuery; bootstrap: SettingsBootstrap | undefined }) {
  const router = useRouter();
  const catalog = useCatalog().data?.data;
  const h = home.data?.data;
  const zone = bootstrap?.clinic.timezone ?? 'America/Vancouver';
  const { offers, serverNow } = useHomeOffers(h, home.data?.savedAt);
  // An older cached Home has no `sections`: the rating follows the settings line, everything else is on.
  const on = (key: HomeSectionKey) => (h?.sections ? h.sections[key] : key === 'rating' ? !!bootstrap?.settings.ratingLine.on : key !== 'results');

  return (
    <>
      <View style={styles.hero}>
        {h ? (
          <>
            <Hero hero={h.hero} />
            {on('rating') ? <RatingSummary rating={h.rating} enabled /> : null}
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
        {/* Booking and browsing never wait on a failed Home load; while loading, the skeleton stands in (Main loading). */}
        {h || home.isError ? (
          <View style={styles.actions}>
            <Button size="lg" icon="calendar-plus" fullWidth onPress={() => router.push('/book/service')}>
              {t('home.book')}
            </Button>
            <Button variant="secondary" icon="receipt" fullWidth onPress={() => router.push('/prices' as Href)}>
              {t('hom.seeAllPrices')}
            </Button>
          </View>
        ) : null}
      </View>

      {h && on('intro') && h.intro ? <Intro intro={h.intro} pillars={h.pillars} /> : null}
      {h?.ways ? <Ways ways={h.ways} /> : null}
      {h && on('concerns') && h.concerns.length ? (
        <Section title={t('home.workOn')}>
          <Rail gap={space['2']}>
            {h.concerns.map((c) => (
              <Chip key={c.id} onPress={() => router.push(`/treatments/list?concern=${c.id}` as Href)}>
                {c.name}
              </Chip>
            ))}
          </Rail>
        </Section>
      ) : null}
      {h && on('featured') ? <PopularRail featured={h.featured} catalog={catalog} serverNow={serverNow} /> : null}
      {on('offers') ? <HomeOffers offers={offers} serverNow={serverNow} zone={zone} titled /> : null}
      {h && on('packages') && h.featuredPackages.length ? <Packages packages={h.featuredPackages} /> : null}
      {h ? <HowToBook payWays={h.payWays ?? null} /> : null}
      {h && on('team') && h.team.length ? <Team team={h.team} /> : null}
      {h?.findUs ? <FindUs findUs={h.findUs} clinic={bootstrap?.clinic} /> : null}
    </>
  );
}

/** Brand card: the photo, eyebrow, title and accent line on the brand surface (NF-33: the DS card, NF-34: 16 / 10 in every state). */
function Hero({ hero }: { hero: HomeContent['hero'] }) {
  return (
    <Card tone="brand" padded={false}>
      <PhotoFrame rounded={false} source={imageFor(hero.photo)} alt={hero.alt} ratio="16 / 10" />
      <View style={styles.brandText}>
        {hero.eyebrow ? (
          <Text variant="overline" tone="onBrand">
            {hero.eyebrow}
          </Text>
        ) : null}
        <Text variant="displayLg" tone="onBrand" accessibilityRole="header">
          {hero.title}
        </Text>
        <Text variant="accentItalic" tone="onBrand">
          {hero.subtitle}
        </Text>
      </View>
    </Card>
  );
}

/** NF-73: two columns break words at 150 %+ text; go to one column there. */
function useColumn() {
  return useWindowDimensions().fontScale >= 1.5 ? styles.oneColumn : undefined;
}

function Intro({ intro, pillars }: { intro: NonNullable<HomeContent['intro']>; pillars: HomeContent['pillars'] }) {
  const column = useColumn();
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.introText}>
        <Text variant="titleMd" accessibilityRole="header">
          {intro.title}
        </Text>
        <Text variant="body" tone="inkMuted">
          {intro.text}
        </Text>
      </View>
      {pillars.length ? (
        <View style={styles.grid}>
          {pillars.map((p) => (
            <View key={p.title} style={[styles.pillar, column, { backgroundColor: colors.surface, borderColor: colors.line }]} accessible accessibilityLabel={`${p.title}. ${p.text}`}>
              <Icon name={p.icon as IconName} size={20} tone="primary" />
              <Text variant="body" strong>
                {p.title}
              </Text>
              <Text variant="caption" tone="inkMuted">
                {p.text}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** "Find your way": four tiles; the fourth is Results while the section is on and pairs are shown, else Gift cards. */
function Ways({ ways }: { ways: NonNullable<HomeContent['ways']> }) {
  const column = useColumn();
  const router = useRouter();
  const tiles: { icon: IconName; title: string; sub: string; href: Href }[] = [
    { icon: 'magnifying-glass', title: t('hom.ways.treatments'), sub: t('hom.ways.treatmentsSub', ways.treatments), href: '/treatments' as Href },
    { icon: 'receipt', title: t('hom.ways.prices'), sub: t('hom.ways.pricesSub'), href: '/prices' as Href },
    { icon: 'package', title: t('hom.ways.packages'), sub: t('hom.ways.packagesSub'), href: '/prices?cat=packages' as Href },
    ways.resultsTile
      ? { icon: 'eye', title: t('hom.ways.results'), sub: t('hom.ways.resultsSub'), href: '/results' as Href }
      : { icon: 'gift', title: t('hom.ways.gift'), sub: t('hom.ways.giftSub'), href: '/wallet/gift/design' as Href },
  ];
  return (
    <Section title={t('hom.ways')}>
      <View style={styles.grid}>
        {tiles.map((tile) => (
          <View key={tile.title} style={[styles.half, column]}>
            <Card fill onPress={() => router.push(tile.href)} accessibilityLabel={`${tile.title}, ${tile.sub}`}>
              <View style={styles.tile}>
                <Dot icon={tile.icon} />
                <View style={styles.tileText}>
                  <Text variant="headline">{tile.title}</Text>
                  <Text variant="caption" tone="inkMuted">
                    {tile.sub}
                  </Text>
                </View>
              </View>
            </Card>
          </View>
        ))}
      </View>
    </Section>
  );
}

function Dot({ icon }: { icon: IconName }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.dot, { backgroundColor: colors.surfaceTint }]}>
      <Icon name={icon} size={20} tone="onTint" />
    </View>
  );
}

/** Up to two packages; "Save $90 on 6 single visits" only when the regular value is known (HOME-SPEC §1 row 7). */
function Packages({ packages }: { packages: HomeContent['featuredPackages'] }) {
  const router = useRouter();
  const { colors } = useTheme();
  const open = () => router.push('/prices?cat=packages' as Href);
  return (
    <Section title={t('hom.packages')} link={{ label: t('hom.allPackages'), onPress: open }}>
      {packages.map((k) => {
        const sessions = t('prc.sessions', { count: k.sessions });
        const save = k.saveCents ? t('prc.save', { amount: money(k.saveCents / 100), count: k.sessions }) : null;
        return (
          <Card key={k.id} onPress={open} accessibilityLabel={[sessions, k.name, moneyExact(k.priceCents / 100), save].filter(Boolean).join(', ')}>
            <View style={styles.pkg}>
              <View style={styles.pkgPhoto}>
                <PhotoFrame source={imageFor(k.photo)} alt={k.name} ratio="1 / 1" rounded={false} />
              </View>
              <View style={styles.pkgText}>
                <Text variant="overline" tone="inkMuted">
                  {sessions}
                </Text>
                <Text variant="headline">{k.name}</Text>
                <Text variant="body" strong>
                  {moneyExact(k.priceCents / 100)}
                </Text>
                {save ? (
                  <Text variant="caption" style={{ color: colors.success }}>
                    {save}
                  </Text>
                ) : null}
              </View>
            </View>
          </Card>
        );
      })}
    </Section>
  );
}

const METHOD: Record<'etransfer' | 'card' | 'wallets', () => string> = {
  etransfer: () => t('pay.method.etransfer'),
  card: () => t('hom.method.card'),
  wallets: () => t('hom.method.wallets'),
};

/**
 * "How booking works": step 2 lists the ways to pay from settings (PAYMENT-RULES §1); with prepay off it is left out
 * and the steps renumber. No fee wording (PAYMENT-RULES §2).
 */
function HowToBook({ payWays }: { payWays: HomeContent['payWays'] | null }) {
  const router = useRouter();
  const { colors } = useTheme();
  const steps: { title: string; sub?: string; body?: ReactNode }[] = [{ title: t('hom.how.choose'), sub: t('hom.how.chooseSub') }];
  if (payWays) {
    const lines: { icon: IconName; title: string; sub: string }[] = [
      {
        icon: 'paper-plane-tilt',
        title: t('hom.how.deposit', { amount: money(payWays.depositCAD) }),
        sub: payWays.depositMethods.length ? t('hom.how.depositSub', { methods: orList(payWays.depositMethods.map((m) => METHOD[m]())) }) : t('hom.how.depositSubNone'),
      },
      ...(payWays.payInFull ? [{ icon: 'credit-card' as IconName, title: t('hom.how.full'), sub: t('hom.how.fullSub') }] : []),
      ...(payWays.financingFromCAD !== null ? [{ icon: 'calendar-blank' as IconName, title: t('hom.how.over'), sub: t('hom.how.overSub', { amount: money(payWays.financingFromCAD) }) }] : []),
    ];
    steps.push({
      title: t('hom.how.pay'),
      body: lines.map((l) => (
        <View key={l.title} style={styles.payLine} accessible accessibilityLabel={`${l.title}. ${l.sub}`}>
          <Icon name={l.icon} size={20} tone="onTint" />
          <View style={styles.flexShrink}>
            <Text variant="body" strong>
              {l.title}
            </Text>
            <Text variant="caption" tone="inkMuted">
              {l.sub}
            </Text>
          </View>
        </View>
      )),
    });
  }
  steps.push({ title: t('hom.how.fresha'), sub: t('hom.how.freshaSub') });
  return (
    <Card tone="tint">
      <View style={styles.how}>
        <View style={styles.introText}>
          <Text variant="titleMd" tone="onTint" accessibilityRole="header">
            {t('hom.how.title')}
          </Text>
          <Text variant="body">{payWays ? t('hom.how.intro') : t('hom.how.introTwo')}</Text>
        </View>
        {steps.map((s, i) => (
          <View key={s.title} style={styles.step}>
            <View style={[styles.num, { backgroundColor: colors.surface }]} accessible accessibilityLabel={t('hom.how.step', { n: i + 1 })}>
              <Text variant="caption" strong tone="onTint">
                {String(i + 1)}
              </Text>
            </View>
            <View style={[styles.flexShrink, s.body ? styles.stepBody : styles.stepText]}>
              <Text variant="body" strong>
                {s.title}
              </Text>
              {s.sub ? (
                <Text variant="caption" tone="inkMuted">
                  {s.sub}
                </Text>
              ) : null}
              {s.body}
            </View>
          </View>
        ))}
        <View style={[styles.fees, { borderTopColor: colors.line }]}>
          <Icon name="shield-check" size={20} color={colors.success} />
          <Text variant="caption" style={styles.flexShrink}>
            {t('hom.how.noFees')}
          </Text>
        </View>
        <View style={styles.start}>
          <Button variant="tertiary" size="sm" iconAfter="caret-right" onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'booking' } })}>
            {t('hom.bookingPolicy')}
          </Button>
        </View>
      </View>
    </Card>
  );
}

/** "Meet the team": a photo tile for each person with consent on file (→ TRT-06); the others as name-and-role rows. */
function Team({ team }: { team: HomeContent['team'] }) {
  const router = useRouter();
  const { colors } = useTheme();
  const shown = team.filter((m) => m.photo);
  const named = team.filter((m) => !m.photo);
  return (
    <Section title={t('hom.team')}>
      {shown.length ? (
        <Rail>
          {shown.map((m) => (
            <FocusPressable
              key={m.id}
              accessibilityRole="button"
              accessibilityLabel={[m.name, m.title].filter(Boolean).join(', ')}
              onPress={() => router.push({ pathname: '/professionals/[id]', params: { id: m.id, back: t('tab.home') } })}
              {...pressFeedback(styles.member, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
            >
              <View style={styles.memberPhoto}>
                <PhotoFrame source={imageFor(m.photo)} alt={m.name} ratio="1 / 1" rounded={false} />
              </View>
              <Text variant="body" strong>
                {m.name}
              </Text>
              {m.title ? (
                <Text variant="caption" tone="inkMuted">
                  {m.title}
                </Text>
              ) : null}
            </FocusPressable>
          ))}
        </Rail>
      ) : null}
      {named.length ? (
        <ListGroup>
          {named.map((m) => (
            <ListRow key={m.id} icon="user-circle" title={m.name} subtitle={m.title ?? undefined} />
          ))}
        </ListGroup>
      ) : null}
    </Section>
  );
}

/** "Find us": photo, address, hours, parking, Directions (the clinic's maps link) and Call (`tel:`). */
function FindUs({ findUs, clinic }: { findUs: NonNullable<HomeContent['findUs']>; clinic: SettingsBootstrap['clinic'] | undefined }) {
  const column = useColumn();
  const url = findUs.directionsUrl ?? (clinic ? directionsUrl(clinic) : null);
  const digits = findUs.phone?.replace(/[^\d+]/g, '');
  return (
    <Section title={t('hom.findUs')}>
      <Card>
        <View style={styles.findUs}>
          {findUs.photo ? (
            <View style={styles.findPhoto}>
              <PhotoFrame source={imageFor(findUs.photo)} alt={findUs.alt} ratio="16 / 9" rounded={false} />
            </View>
          ) : null}
          <InfoLine icon="storefront">
            <Text variant="body" strong>
              {findUs.address}
            </Text>
            {findUs.directions ? (
              <Text variant="caption" tone="inkMuted">
                {findUs.directions}
              </Text>
            ) : null}
          </InfoLine>
          {findUs.hours.length ? (
            <InfoLine icon="clock">
              {findUs.hours.map((line) => (
                <Text key={line} variant="body">
                  {line}
                </Text>
              ))}
            </InfoLine>
          ) : null}
          {findUs.parking ? (
            <InfoLine icon="info">
              <Text variant="body">{findUs.parking}</Text>
            </InfoLine>
          ) : null}
          <View style={styles.grid}>
            {url ? (
              <View style={[styles.half, column]}>
                <Button variant="secondary" icon="arrow-square-out" fullWidth fit onPress={() => Linking.openURL(url).catch(() => undefined)}>
                  {t('hom.directions')}
                </Button>
              </View>
            ) : null}
            {digits ? (
              <View style={[styles.half, column]}>
                <Button variant="secondary" icon="phone" fullWidth fit onPress={() => Linking.openURL(`tel:${digits}`).catch(() => undefined)}>
                  {t('hom.call')}
                </Button>
              </View>
            ) : null}
          </View>
        </View>
      </Card>
    </Section>
  );
}

function InfoLine({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <View style={styles.infoLine}>
      <Icon name={icon} size={20} tone="inkMuted" />
      <View style={styles.flexShrink}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: space['4'] },
  brandText: { gap: space['2'], paddingHorizontal: space['5'], paddingTop: space['4'], paddingBottom: space['6'] },
  actions: { gap: space['2'] },
  section: { gap: space['3'] },
  introText: { gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  // Two per row at any width: (100% − one gap) / 2.
  half: { flexBasis: '47%', flexGrow: 1 },
  oneColumn: { flexBasis: '100%' },
  pillar: { flexBasis: '47%', flexGrow: 1, gap: 6, padding: space['3'], borderRadius: radius.md, borderWidth: 1 },
  tile: { gap: space['3'], minHeight: 104 },
  tileText: { gap: space['0-5'] },
  dot: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  pkg: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pkgPhoto: { width: 88, borderRadius: radius.md, overflow: 'hidden' },
  pkgText: { flex: 1, gap: space['1'] },
  how: { gap: space['4'] },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: space['3'] },
  num: { minWidth: 28, minHeight: 28, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  stepText: { gap: space['0-5'] },
  stepBody: { gap: space['2'] },
  payLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  flexShrink: { flexShrink: 1, flexGrow: 1 },
  fees: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: space['3'], borderTopWidth: 1 },
  start: { alignItems: 'flex-start' },
  member: { width: 148, gap: space['2'], borderRadius: radius.lg },
  memberPhoto: { borderRadius: radius.lg, overflow: 'hidden' },
  findUs: { gap: 14 },
  findPhoto: { borderRadius: radius.md, overflow: 'hidden' },
  infoLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
});

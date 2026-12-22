import type { Catalog, Result, Service, ServiceAreas, ServiceFacts } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { Redirect, Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, View } from 'react-native';
import {
  Badge,
  Banner,
  Button,
  CareTimeline,
  FAQBlock,
  Icon,
  ListGroup,
  ListRow,
  PhotoFrame,
  PriceTag,
  RichText,
  Screen,
  Sheet,
  Skeleton,
  Text,
  UrgentLine,
} from '../../components';
import { OPACITY_UNAVAILABLE } from '../../components/press';
import { ContentGate } from '../../content/ContentGate';
import { imageFor } from '../../content/images';
import { useCatalog, useResults } from '../../content/queries';
import { hoursLabel } from '../../content/clinic';
import { t } from '../../i18n';
import { clinicDate, knownName, money } from '../../i18n/format';
import { priceLabel } from '../../booking/summary';
import { orList } from '../../payments/prepay';
import { OLD_LINK_HREF } from '../../navigation/routes';
import { useSettings } from '../../settings/useSettings';
import { useTheme } from '../../theme/ThemeProvider';
import { analytics } from '../../lib/analytics';

/** `/treatments/[id]` — TRT-05 detail (standard, FAQ, per-area, consultation, promo) and TRT-07 unavailable/archived. */
export default function TreatmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const catalog = useCatalog();
  return (
    <>
      <Stack.Screen options={{ title: '', headerBackTitle: t('tab.treatments') }} />
      <ContentGate query={catalog} skeleton={<Screen topInset={false}><Skeleton lines={4} /></Screen>}>
        {(data) => {
          const service = data.services.find((s) => s.id === id);
          if (!service) return <Gone />;
          if (service.status !== 'live') return <NotBookable service={service} catalog={data} />;
          // D-QA-71 price=free: arranged by Call or Text, never booked in Fresha.
          return service.bookVia === 'contact' ? <ContactDetail service={service} catalog={data} /> : <Detail service={service} catalog={data} />;
        }}
      </ContentGate>
    </>
  );
}

/** Unknown or removed treatment ids behave like any old link (LEG 07). */
function Gone() {
  return <Redirect href={OLD_LINK_HREF} />;
}

/** "Naz", "Naz and Maria", "Naz, Maria and Anna". */
const andList = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${t('common.and')} ${names.at(-1)}`);

function Detail({ service, catalog }: { service: Service; catalog: Catalog }) {
  const router = useRouter();
  const settingsData = useSettings().data?.data;
  const settings = settingsData?.settings;
  const zone = settingsData?.clinic.timezone ?? 'America/Vancouver';
  const [care, setCare] = useState(false);
  const category = catalog.categories.find((c) => c.id === service.categoryId)?.name;
  useEffect(() => {
    analytics.track('treatment_viewed', { service_id: service.id, category: service.categoryId, price_kind: service.price.kind.toLowerCase(), source: 'detail' });
  }, [service.id, service.categoryId, service.price.kind]);
  const performers = catalog.professionals.filter((p) => service.professionals.includes(p.id));
  const withProfile = performers.filter((p) => p.profile);
  const consult = service.price.kind === 'consultation';
  const mode = settings?.bookingMode ?? 'handoff';
  const consultPrice = settings ? money(settings.consultation.priceCAD) : null;

  // NANO-17 (D-QA-70): the ways-to-pay line is built from settings (STF-32 "Ways to pay on treatments", STF-46) and never implies
  // approval. Pay over time is named only from `financing.offerFromCAD`, checked on the highest exact price: a fixed
  // price or a fixed area price (12D HIFU, up to $750: yes; Hydrafacial $175: no). Call-or-text services have no line.
  const pp = settings?.prepay;
  const g = settings?.paymentMethods;
  const providers = [pp?.financing?.klarna && g?.klarna && t('pay.method.klarna'), pp?.financing?.affirm && g?.affirm && t('pay.method.affirm')].filter(Boolean) as string[];
  const exactPrices = [
    ...(service.price.kind === 'fixed' && service.price.amount !== undefined ? [service.price.amount] : []),
    ...[...(service.areas?.women ?? []), ...(service.areas?.men ?? [])].filter((a) => a.kind === 'fixed').map((a) => a.price),
  ];
  const highest = exactPrices.length ? Math.max(...exactPrices) : 0;
  const deposit = pp ? money(pp.amountCAD) : '';
  const payLine =
    !settings?.financingLine.on || !pp?.enabled || mode !== 'handoff' || service.bookVia === 'contact'
      ? null
      : consult
        ? t('trt.pay.consult', { amount: money(settings.consultation.priceCAD) })
        : pp.financing?.enabled && providers.length && highest > 0 && highest >= pp.financing.offerFromCAD
          ? t('trt.pay.over', { deposit, providers: orList(providers) })
          : t('trt.pay.plain', { deposit });

  const book = (): Href =>
    mode === 'handoff'
      ? (`/book/how-it-works?service=${service.id}` as Href)
      : (`/book/professional?service=${service.id}` as Href);

  const footer = consult ? (
    <Button size="lg" icon="chat-circle" fullWidth disabled={!consultPrice} onPress={() => router.push(book())}>
      {t('trt.bookConsult', { price: consultPrice ?? '' })}
    </Button>
  ) : service.perArea ? (
    <Button size="lg" fullWidth onPress={() => router.push(`/book/areas?service=${service.id}` as Href)}>
      {t('trt.chooseAreasCta')}
    </Button>
  ) : (
    // NF-20 (D-QA-72): the next screen is BKG-12 in the app, not Fresha, so no trailing external-link icon.
    <Button size="lg" fullWidth onPress={() => router.push(book())}>
      {t('trt.bookThis')}
    </Button>
  );

  return (
    <Screen topInset={false} footer={footer}>
      <PhotoFrame source={imageFor(service.photo)} alt={service.name} ratio="16 / 10" />
      <View style={styles.heading}>
        {category ? (
          <Text variant="overline" tone="inkMuted">
            {category}
          </Text>
        ) : null}
        <Text variant="titleLg" accessibilityRole="header">
          {service.name}
        </Text>
        <View style={styles.meta}>
          {/* price=promo (NG-FE-9): server-computed from a live offer; "Offer ends 31 Oct" in clinic time. */}
          <PriceTag {...service.price} endsAt={service.price.endsAt ? clinicDate(service.price.endsAt, zone) : undefined} />
          {service.durationLabel ? (
            <View style={styles.inline}>
              <Icon name="clock" size={16} tone="inkMuted" />
              <Text variant="caption" tone="inkMuted">
                {service.durationLabel}
              </Text>
            </View>
          ) : null}
        </View>
        {payLine ? (
          <View style={styles.payLine}>
            <View style={styles.payIcon}>
              <Icon name="wallet" size={16} tone="inkMuted" />
            </View>
            <Text variant="caption" tone="inkMuted" style={styles.flex1}>
              {payLine}
            </Text>
          </View>
        ) : null}
        {consult && settings && !payLine ? (
          <View style={styles.inline}>
            {settings.sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
            <Text variant="caption" tone="inkMuted">
              {settings.consultation.credited
                ? t('trt.consultationCredited', { price: money(settings.consultation.priceCAD) })
                : t('trt.consultation', { price: money(settings.consultation.priceCAD) })}
            </Text>
          </View>
        ) : null}
      </View>

      {service.description ? <RichText variant="bodyLg">{service.description}</RichText> : null}

      {/* D-QA-70 one scroll: facts, areas and prices, What to expect, Before and after, FAQ, then the related rows. */}
      {service.facts ? <FactsGrid facts={service.facts} /> : null}
      {service.perArea && service.areas && (service.areas.women.length || service.areas.men.length) ? (
        <AreasGroup service={service} areas={service.areas} />
      ) : service.perArea && service.price.amount !== undefined ? (
        <ListGroup>
          <ListRow
            icon="map-trifold"
            title={t('trt.chooseAreas')}
            subtitle={t('trt.chooseAreasSub', { price: money(service.price.amount) })}
            onPress={() => router.push(`/book/areas?service=${service.id}` as Href)}
          />
        </ListGroup>
      ) : null}
      {service.steps?.length ? <Steps steps={service.steps} /> : null}
      <ResultsRow service={service} />

      {service.faq.length ? (
        <View style={styles.faq}>
          {service.sample ? <Badge tone="sample">{t('trt.faqSample')}</Badge> : null}
          <FAQBlock title={t('trt.faqTitle', { name: service.name })} items={service.faq} defaultOpen={0} />
        </View>
      ) : null}

      {/* NG-FE-8: the box only when it has a row. */}
      {service.care.length || service.suitabilityArticle || performers.length ? (
        <ListGroup>
          {service.care.length ? (
            <ListRow icon="calendar-check" title={t('trt.preparation')} subtitle={t('trt.preparationSub')} onPress={() => setCare(true)} />
          ) : null}
          {service.suitabilityArticle ? (
            <ListRow
              icon="question"
              title={t('trt.suitability')}
              subtitle={t('trt.suitabilitySub')}
              onPress={() => router.push({ pathname: '/support/[article]', params: { article: service.suitabilityArticle! } })}
            />
          ) : null}
          {/* One "Who performs it" row with the known names ("Naz and Maria", D-QA-75; N-TRT-3, NG-FE-other f). Profiles only with
              consent on file (C5): the row opens the first profile, or is plain when none has one. */}
          {performers.length ? (
            <ListRow
              icon="user-circle"
              title={t('trt.performedBy')}
              subtitle={andList(performers.map((p) => knownName(p.name)))}
              onPress={withProfile[0] ? () => router.push({ pathname: '/professionals/[id]', params: { id: withProfile[0]!.id, back: service.name } }) : undefined}
            />
          ) : null}
        </ListGroup>
      ) : null}

      <Modal visible={care} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setCare(false)}>
        <CareSheet service={service} onClose={() => setCare(false)} />
      </Modal>
    </Screen>
  );
}

/**
 * TRT-05 "Areas and prices": the first four areas, "See all {n} areas" → BKG-10 when there are more, and the per-visit
 * limit as the footer (D-QA-70). The women's (generic) list first; the men's list only when there is no other.
 */
function AreasGroup({ service, areas }: { service: Service; areas: ServiceAreas }) {
  const router = useRouter();
  const list = areas.women.length ? areas.women : areas.men;
  const total = areas.women.length + areas.men.length;
  const open = () => router.push(`/book/areas?service=${service.id}` as Href);
  return (
    <ListGroup header={t('trt.areas')} footer={t('trt.areasMax', { count: areas.maxAreasPerVisit })}>
      {list.slice(0, 4).map((a) => (
        <ListRow key={a.name} title={a.name} value={a.kind === 'from' ? `${t('price.from')} ${money(a.price)}` : money(a.price)} />
      ))}
      {total > 4 ? <ListRow icon="list-checks" title={t('trt.areasAll', { count: total })} onPress={open} /> : null}
    </ListGroup>
  );
}

const FACTS: (keyof ServiceFacts)[] = ['duration', 'discomfort', 'sessions', 'downtime'];
/** TRT-05 2×2 facts grid (CONTENT-IMPORT §5): a tile per fact the clinic gave. */
function FactsGrid({ facts }: { facts: ServiceFacts }) {
  const { colors } = useTheme();
  const shown = FACTS.filter((k) => facts[k]);
  if (!shown.length) return null;
  return (
    <View style={styles.facts}>
      {shown.map((k) => (
        <View key={k} accessible accessibilityLabel={`${t(`trt.fact.${k}`)}: ${facts[k]}`} style={[styles.fact, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text variant="caption" tone="inkMuted">
            {t(`trt.fact.${k}`)}
          </Text>
          <Text variant="body" strong>
            {facts[k]}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** TRT-05 "What to expect": numbered steps on the tinted card. */
function Steps({ steps }: { steps: NonNullable<Service['steps']> }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.steps, { backgroundColor: colors.surfaceTint }]}>
      <Text variant="titleMd" accessibilityRole="header" tone="onTint">
        {t('trt.expect')}
      </Text>
      {steps.map((st, i) => (
        <View key={`${i}-${st.title}`} style={styles.step} accessible accessibilityLabel={`${i + 1}. ${st.title}. ${st.text}`}>
          <View style={[styles.stepNumber, { backgroundColor: colors.primary }]}>
            <Text variant="label" tone="onPrimary">
              {String(i + 1)}
            </Text>
          </View>
          <View style={styles.flexShrink}>
            <Text variant="body" strong tone="onTint">
              {st.title}
            </Text>
            <Text variant="caption" tone="onTint">
              {st.text}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** TRT-05 "Before and after": the pairs for this treatment that are on in STF-48; hidden when there are none. */
function ResultsRow({ service }: { service: Service }) {
  const router = useRouter();
  const results = useResults().data?.data.results ?? [];
  const mine = results.filter((r: Result) => r.serviceId === service.id);
  if (!mine.length) return null;
  return (
    <ListGroup>
      <ListRow
        icon="eye"
        title={t('trt.results')}
        subtitle={t('trt.resultsSub', { count: mine.length, name: service.name })}
        onPress={() => router.push({ pathname: '/results', params: { service: service.id } })}
      />
    </ListGroup>
  );
}

/** TRT-05 price=free (D-QA-71): "Free", Call or Text, the clinic's hours and address. No Book, areas or payment. */
function ContactDetail({ service, catalog }: { service: Service; catalog: Catalog }) {
  const bootstrap = useSettings().data?.data;
  const clinic = bootstrap?.clinic;
  const category = catalog.categories.find((c) => c.id === service.categoryId)?.name;
  const phone = clinic?.phone ?? null;
  const digits = phone?.replace(/[^\d+]/g, '');
  // "Text us" goes to the clinic's text line when it has one, else the phone (CONTENT-IMPORT §5).
  const textDigits = clinic?.textLine?.replace(/[^\d+]/g, '') || digits;
  const hours = hoursLabel(bootstrap?.settings.clinicHours ?? null, '–');
  useEffect(() => {
    analytics.track('treatment_viewed', { service_id: service.id, category: service.categoryId, price_kind: 'free', source: 'detail' });
  }, [service.id, service.categoryId]);
  return (
    <Screen
      topInset={false}
      footer={
        digits ? (
          <View style={styles.footerStack}>
            <Button size="lg" icon="phone" fullWidth onPress={() => Linking.openURL(`tel:${digits}`).catch(() => undefined)}>
              {t('trt.call', { phone: phone! })}
            </Button>
            <Button size="lg" variant="secondary" icon="chat-circle" fullWidth onPress={() => Linking.openURL(`sms:${textDigits}`).catch(() => undefined)}>
              {t('trt.text')}
            </Button>
          </View>
        ) : undefined
      }
    >
      <PhotoFrame source={imageFor(service.photo)} alt={service.name} ratio="16 / 10" />
      <View style={styles.heading}>
        {category ? (
          <Text variant="overline" tone="inkMuted">
            {category}
          </Text>
        ) : null}
        <Text variant="titleLg" accessibilityRole="header">
          {service.name}
        </Text>
        <View style={styles.meta}>
          <Text variant="headline" tone="inkDisplay">{t('trt.free')}</Text>
          {service.durationLabel ? (
            <View style={styles.inline}>
              <Icon name="clock" size={16} tone="inkMuted" />
              <Text variant="caption" tone="inkMuted">
                {service.durationLabel}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.inline}>
          <Icon name="phone" size={16} tone="inkMuted" />
          <Text variant="caption" tone="inkMuted">
            {t('trt.freeLine')}
          </Text>
        </View>
      </View>
      {service.description ? <RichText variant="bodyLg">{service.description}</RichText> : null}
      {clinic ? (
        <ListGroup>
          {hours ? <ListRow icon="clock" title={t('trt.hours')} subtitle={hours} /> : null}
          <ListRow icon="map-pin" title={clinic.address} subtitle={clinic.directionsText ?? undefined} />
        </ListGroup>
      ) : null}
    </Screen>
  );
}

/** Preparation and aftercare from the service's clinic-approved content (NOTIF 03). CAR-01 adds visit dates in NANO-04. */
function CareSheet({ service, onClose }: { service: Service; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <ScrollView style={{ backgroundColor: colors.surfaceRaised }} contentContainerStyle={styles.flexGrow}>
      <Sheet title={t('care.title', { name: service.name })} onClose={onClose}>
        {service.sample ? <Badge tone="sample">{t('care.sample')}</Badge> : null}
        <CareTimeline steps={service.care} />
        <UrgentLine text={t('care.urgent')} />
      </Sheet>
    </ScrollView>
  );
}

/** TRT-07 — not bookable now, or no longer offered. Similar live treatments and the clinic are always offered. */
function NotBookable({ service, catalog }: { service: Service; catalog: Catalog }) {
  const router = useRouter();
  const similar = catalog.services.filter((s) => s.categoryId === service.categoryId && s.id !== service.id && s.status === 'live');
  const category = catalog.categories.find((c) => c.id === service.categoryId)?.name;
  return (
    <Screen
      topInset={false}
      footer={
        <Button size="lg" icon="chat-circle" fullWidth onPress={() => router.push({ pathname: '/support/contact', params: { topic: service.name } })}>
          {t('trt.askClinic')}
        </Button>
      }
    >
      <PhotoFrame source={imageFor(service.photo)} alt={service.name} ratio="16 / 10" dimmed dimOpacity={OPACITY_UNAVAILABLE} />
      <View style={styles.heading}>
        {category ? (
          <Text variant="overline" tone="inkMuted">
            {category}
          </Text>
        ) : null}
        <Text variant="titleLg" accessibilityRole="header">
          {service.name}
        </Text>
      </View>
      {service.status === 'unavailable' ? (
        <Banner tone="info" title={t('trt.unavailable.title')}>
          {t('trt.unavailable.body')}
        </Banner>
      ) : (
        <Banner tone="neutral" title={t('trt.archived.title')}>
          {t('trt.archived.body')}
        </Banner>
      )}
      {/* TRT-07: "Similar treatments" is a muted paragraph above a header-less group (NG-FE-other g). */}
      {similar.length ? (
        <Text variant="body" tone="inkMuted">
          {t('trt.similar')}
        </Text>
      ) : null}
      {similar.length ? (
        <ListGroup>
          {similar.map((s) => (
            <ListRow
              key={s.id}
              title={s.name}
              subtitle={priceLabel(s.price, null)}
              onPress={() => router.push({ pathname: '/treatments/[id]', params: { id: s.id } })}
            />
          ))}
        </ListGroup>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flexGrow: { flexGrow: 1 },
  heading: { gap: space['2'] },
  // TRT-05 (v1.4): price and duration 16 apart (R5-DS-7).
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space['4'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space['1'], flexWrap: 'wrap' },
  faq: { gap: space['2'] },
  flexShrink: { flexShrink: 1, gap: space['1'] },
  // NF-55: icon beside the text, wrapped lines align with the first line.
  payLine: { flexDirection: 'row', alignItems: 'flex-start', gap: space['2'] },
  payIcon: { marginTop: 2 },
  flex1: { flex: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  // Two per row at any width: (100% − one gap) / 2.
  fact: { flexBasis: '47%', flexGrow: 1, gap: space['0-5'], padding: space['3'], borderRadius: radius.md, borderWidth: 1 },
  steps: { gap: space['3'], padding: space['4'], borderRadius: radius.lg },
  step: { flexDirection: 'row', gap: space['3'], alignItems: 'flex-start' },
  stepNumber: { minWidth: 26, minHeight: 26, aspectRatio: 1, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  footerStack: { gap: space['2'] },
});

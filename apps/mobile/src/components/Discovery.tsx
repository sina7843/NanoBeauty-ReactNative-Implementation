import type { Offer, Price } from '@nano/contracts';
import { radius, size as sizes, space } from '@nano/design-tokens';
import { useState } from 'react';
import { Image, Linking, StyleSheet, TextInput, View, type ImageSourcePropType } from 'react-native';
import { imageFor } from '../content/images';
import { t } from '../i18n';
import { clinicDateTime } from '../i18n/format';
import { Text } from '../theme/Text';
import { useReducedMotion } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import { Badge, SampleBadge } from './Badge';
import { Banner } from './Banner';
import { Button, IconButton, TextLink } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';
import { FocusPressable, pressFeedback } from './press';
import { RichText } from './RichText';
import { PhotoFrame, PriceTag, priceTagLabel } from './Status';

export interface ServiceCardProps {
  name: string;
  category?: string;
  duration?: string | null;
  price?: Price;
  consultation?: boolean;
  /** Text in place of the PriceTag: "Free · Call or text" for a Call-or-text treatment (D-QA-71). */
  priceText?: string;
  photo?: string | null;
  /** A photo the caller already resolved (staff preview of a library photo, R4-DS-2); wins over `photo`. */
  photoSource?: ImageSourcePropType | null;
  /** `stacked` (photo on top) for featured spots; `row` (thumbnail) for dense lists. */
  layout?: 'stacked' | 'row';
  photoRatio?: '16 / 10' | '16 / 9' | '4 / 3' | '5 / 2';
  onPress: () => void;
}

/** A treatment from the approved catalogue; the whole card opens its detail (DISC 02, 07). */
export function ServiceCard({ name, category, duration, price, consultation, priceText, photo, photoSource, layout = 'stacked', photoRatio = '16 / 10', onPress }: ServiceCardProps) {
  const { colors } = useTheme();
  const meta = (
    <>
      {category ? (
        <Text variant="overline" tone="inkMuted">
          {category}
        </Text>
      ) : null}
      <Text variant={layout === 'row' ? 'headline' : 'titleMd'}>{name}</Text>
      <View style={styles.meta}>
        {duration ? (
          <View style={styles.inline}>
            <Icon name="clock" size={16} tone="inkMuted" />
            <Text variant="caption" tone="inkMuted">
              {duration}
            </Text>
          </View>
        ) : null}
        {consultation ? (
          <Badge tone="info" icon="chat-circle-text">
            {t('service.consultFirst')}
          </Badge>
        ) : null}
      </View>
      {/* List rows show the promo and the struck regular price, not the end date (TRT-02, NG-FE-9). */}
      {priceText ? (
        <Text variant="body" strong>
          {priceText}
        </Text>
      ) : price ? (
        <PriceTag {...price} endsAt={undefined} />
      ) : null}
    </>
  );
  // R4-TRT-3: the spoken label is what a sighted person reads, the price included.
  const label = [category, name, duration, priceText ?? (price && !consultation ? priceTagLabel(price) : null), consultation ? t('service.consultFirst') : null].filter(Boolean).join(', ');
  if (layout === 'row') {
    const source = photoSource ?? imageFor(photo);
    return (
      <Card padded={false} photo onPress={onPress} accessibilityLabel={label}>
        <View style={styles.row}>
          <View style={[styles.thumb, { backgroundColor: colors.surfaceMuted }]}>
            {source ? <Image source={source} style={styles.thumbImage} resizeMode="cover" accessible={false} /> : <Icon name="compass" size={24} tone="inkMuted" />}
          </View>
          <View style={styles.body}>{meta}</View>
        </View>
      </Card>
    );
  }
  return (
    <Card padded={false} photo onPress={onPress} accessibilityLabel={label}>
      <PhotoFrame source={photoSource ?? imageFor(photo)} ratio={photoRatio} rounded={false} />
      <View style={[styles.body, styles.stackedBody]}>{meta}</View>
    </Card>
  );
}

const OFFER_BADGE: Partial<Record<Offer['state'], ['info' | 'neutral' | 'warning', 'offer.state.upcoming' | 'offer.state.expired' | 'offer.state.paused']>> = {
  upcoming: ['info', 'offer.state.upcoming'],
  expired: ['neutral', 'offer.state.expired'],
  paused: ['warning', 'offer.state.paused'],
};

const HOUR = 3_600_000;

/** MOT-06: "· 5 h left" / "· 40 min left" in the last 24 hours of a live offer, from server time; null otherwise. */
export function timeLeft(endsAt: string, serverNow: number): string | null {
  const ms = Date.parse(endsAt) - serverNow;
  if (!(ms > 0) || ms > 24 * HOUR) return null;
  return ms >= HOUR ? t('offer.leftHours', { n: Math.floor(ms / HOUR) }) : t('offer.leftMinutes', { n: Math.max(1, Math.floor(ms / 60_000)) });
}

/**
 * A published campaign (PROMO 01–05, 09). The end time is absolute, from the server. With `serverNow` a live offer in
 * its last day also says how long is left, as plain text that updates with the data (Reduce Motion: absolute only).
 */
export function OfferCard({
  offer,
  timeZone,
  serverNow,
  onOpen,
  onTerms,
}: {
  offer: Offer;
  timeZone: string;
  /** Server "now" (content/offerClock useServerNow); never the device clock alone. */
  serverNow?: number;
  onOpen: () => void;
  onTerms: () => void;
}) {
  const reduced = useReducedMotion();
  const badge = OFFER_BADGE[offer.state];
  const inactive = offer.state === 'expired' || offer.state === 'paused';
  const left = offer.state === 'live' && serverNow != null && !reduced ? timeLeft(offer.endsAt, serverNow) : null;
  const when =
    offer.state === 'upcoming'
      ? t('offer.starts', { when: clinicDateTime(offer.startsAt, timeZone) })
      : t(offer.state === 'expired' ? 'offer.ended' : 'offer.ends', { when: clinicDateTime(offer.endsAt, timeZone) }) + (left ? ` · ${left}` : '');
  // DS-7: an article, not one big button. The photo and title open the offer; the CTA and Terms stay separate controls.
  return (
    <Card padded={false}>
      <FocusPressable accessibilityRole="button" accessibilityLabel={`${offer.eyebrow}, ${offer.title}, ${when}`} onPress={onOpen}>
        <PhotoFrame source={imageFor(offer.photo)} ratio="16 / 9" label={t('photo.pending')} rounded={false} dimmed={inactive} />
      </FocusPressable>
      <View style={[styles.body, styles.stackedBody]}>
        <View style={styles.offerTop}>
          <Text variant="overline" tone="primary" numberOfLines={1} style={styles.offerEyebrow}>
            {offer.eyebrow}
          </Text>
          <View style={styles.offerBadges}>
            {offer.sample ? <Badge tone="sample">{t('badge.sample')}</Badge> : null}
            {badge ? <Badge tone={badge[0]}>{t(badge[1])}</Badge> : null}
          </View>
        </View>
        <Text variant="titleMd">{offer.title}</Text>
        {offer.summary ? (
          <Text variant="body" tone="inkMuted">
            {offer.summary}
          </Text>
        ) : null}
        <View style={styles.inline}>
          <Icon name="clock" size={16} />
          <Text variant="caption">{when}</Text>
        </View>
        <View style={styles.offerActions}>
          <Button variant="secondary" size="sm" iconAfter={offer.state === 'expired' ? undefined : 'caret-right'} onPress={onOpen}>
            {offer.state === 'expired' ? t('offer.browse') : t('offer.cardCta')}
          </Button>
          {/* `.nb-textlink`: 24 dp visual, 48 dp target via hitSlop. */}
          <TextLink onPress={onTerms}>{t('offer.termsShort')}</TextLink>
        </View>
      </View>
    </Card>
  );
}

/** Search treatments, concerns and approved aliases (DISC 03). */
export function SearchField({
  value,
  onChangeText,
  placeholder = t('search.placeholder'),
  autoFocus,
  onFocus,
  onSubmit,
  keyboardType,
  capitalize = 'none',
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onFocus?: () => void;
  /** Search on Enter (STF-11 lookup, N-STF-12). */
  onSubmit?: () => void;
  keyboardType?: 'default' | 'phone-pad';
  capitalize?: 'none' | 'characters';
}) {
  const { colors, type } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      accessibilityRole="search"
      style={[styles.search, { backgroundColor: focused ? colors.surface : colors.surfaceMuted, borderColor: focused ? colors.focus : 'transparent' }]}
    >
      <Icon name="magnifying-glass" size={20} tone="inkMuted" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.inkMuted}
        accessibilityLabel={placeholder}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize={capitalize}
        keyboardType={keyboardType}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        style={[type('body'), styles.searchInput, { fontSize: 16, lineHeight: 22, color: colors.ink }]}
      />
      {value ? <IconButton size="search" icon="x" label={t('search.clear')} onPress={() => onChangeText('')} /> : null}
    </View>
  );
}

/** One answer open at a time; answers never promise results (DISC 12). */
export function FAQBlock({ items, title = t('faq.title'), defaultOpen = -1 }: { items: { q: string; a: string }[]; title?: string; /** Index opened initially; none unless the content flags one (DS-15). */ defaultOpen?: number }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={styles.faq}>
      <Text variant="overline" tone="inkMuted" accessibilityRole="header" style={styles.faqHead}>
        {title}
      </Text>
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {items.map((item, i) => (
          <View key={item.q} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : undefined}>
            <FocusPressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open === i }}
              onPress={() => setOpen(open === i ? -1 : i)}
              {...pressFeedback(styles.faqQ, { pressedColor: colors.surfacePressed, rippleColor: colors.surfacePressed })}
            >
              <Text variant="body" strong style={styles.flex}>
                {item.q}
              </Text>
              <Icon name={open === i ? 'caret-up' : 'caret-down'} size={18} tone="inkMuted" />
            </FocusPressable>
            {open === i ? (
              <RichText variant="body" tone="inkMuted" style={styles.faqA}>
                {item.a}
              </RichText>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Preparation and aftercare from clinic-approved content only; static, no progress or predictions. */
export function CareTimeline({ steps }: { steps: { when: string; title: string; text?: string; state?: 'done' | 'now' | 'upcoming' }[] }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="list" style={styles.care}>
      {steps.map((step, i) => (
        <View key={i} style={[styles.careStep, i < steps.length - 1 && styles.careStepGap]}>
          {i < steps.length - 1 ? <View style={[styles.careLine, { backgroundColor: colors.line }]} /> : null}
          <View
            style={[
              styles.careDot,
              step.state === 'now'
                ? { borderColor: colors.primary, borderWidth: 7, backgroundColor: colors.surface }
                : { borderColor: step.state === 'done' ? colors.primary : colors.lineStrong, borderWidth: 2, backgroundColor: step.state === 'done' ? colors.primary : colors.surface },
            ]}
          >
            {step.state === 'done' ? <Icon name="check" size={12} color={colors.onPrimary} /> : null}
          </View>
          <View style={styles.careText}>
            <Text variant="overline" tone="inkMuted">
              {step.when}
            </Text>
            <Text variant="body" strong>
              {step.title}
            </Text>
            {step.text ? (
              <Text variant="body" tone="inkMuted">
                {step.text}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Contextual help (SUP-03): a white card with the reference in a monospace chip, approved channels, response time,
 * an open/closed banner when the clinic publishes hours (`open` true/false; null/undefined = say nothing) and the
 * urgent-care line. Without a phone the card offers the in-app question form through `onAsk` (D-QA-03).
 */
export function SupportContext({
  topic,
  reference,
  hours,
  response,
  phone,
  textLine,
  onAsk,
  sample,
}: {
  topic: string;
  reference?: string;
  hours: string;
  response?: string;
  /** Clinic number; Call/Text are hidden until it exists (docs/deviations.md). */
  phone: string | null;
  /** STF-31 "Text line" when texts go to another number than calls (N-SEL-11). */
  textLine?: string | null;
  /** Opens the in-app question form (/support/ask). Shown as the fallback when there is no phone. */
  onAsk?: () => void;
  /** D-QA-06: the clinic's phone / hours are sample values (`settings.sample`) → Sample badge (NG-X-2). */
  sample?: boolean;
}) {
  const { colors } = useTheme();
  const digits = phone?.replace(/[^\d+]/g, '');
  const textDigits = textLine?.replace(/[^\d+]/g, '') || digits;
  return (
    <View testID="support-context" style={[styles.support, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={styles.supportTop}>
        <Text variant="overline" tone="inkMuted" style={styles.flex}>
          {t('support.helpWith', { topic })}
        </Text>
        {sample ? <SampleBadge /> : null}
      </View>
      {reference ? (
        // A real chip View: RN ignores radius and padding on nested Text (NG-DS-14).
        <View style={styles.refRow} accessible accessibilityLabel={t('support.yourReference', { reference })}>
          <Text variant="body">{t('support.yourReference', { reference: '' }).trim()}</Text>
          <View testID="ref-chip" style={[styles.refChip, { backgroundColor: colors.surfaceMuted }]}>
            <Text variant="body" selectable style={styles.ref}>
              {reference}
            </Text>
          </View>
        </View>
      ) : null}
      {digits ? (
        <View style={styles.supportActions}>
          <View style={styles.flex}>
            <Button variant="secondary" icon="phone" fullWidth onPress={() => Linking.openURL(`tel:${digits}`).catch(() => undefined)}>
              {t('sup.call')}
            </Button>
          </View>
          <View style={styles.flex}>
            <Button variant="secondary" icon="chat-circle-text" fullWidth onPress={() => Linking.openURL(`sms:${textDigits}`).catch(() => undefined)}>
              {t('sup.text')}
            </Button>
          </View>
        </View>
      ) : onAsk ? (
        <View style={styles.supportAsk}>
          <Text variant="body" tone="inkMuted">
            {t('sup.noPhone')}
          </Text>
          <Button variant="secondary" icon="chat-circle-text" fullWidth onPress={onAsk}>
            {t('sup.askClinic')}
          </Button>
        </View>
      ) : null}
      <Text variant="caption" tone="inkMuted">
        {response ? `${hours} · ${response}` : hours}
      </Text>
      <UrgentLine />
    </View>
  );
}

/** SUP-03 open/closed Banner, BELOW the SupportContext card (NG-BV-11). Nothing is claimed without published hours. */
export function OpenNowBanner({ open }: { open: boolean | null }) {
  if (open == null) return null;
  return (
    <Banner tone={open ? 'success' : 'info'} title={t(open ? 'support.open.title' : 'support.closed.title')}>
      {t(open ? 'support.open.body' : 'support.closed.body')}
    </Banner>
  );
}

export function UrgentLine({ text = t('sup.urgent') }: { text?: string }) {
  return (
    <View style={styles.inlineTop}>
      <Icon name="first-aid-kit" size={16} tone="inkMuted" />
      <Text variant="caption" tone="inkMuted" style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

/** Optional rating line (DISC 13): off by default; always names the source and count. */
export function RatingSummary({ rating, enabled }: { rating: { value: number; count: number; source: string } | null; enabled: boolean }) {
  const { colors } = useTheme();
  if (!enabled || !rating) return null;
  if (!rating.count) {
    return (
      <View style={styles.inline}>
        <Icon name="star" size={16} tone="inkMuted" />
        <Text variant="caption" tone="inkMuted">
          {t('rating.none')}
        </Text>
      </View>
    );
  }
  const filled = Math.round(rating.value);
  return (
    <View
      style={styles.rating}
      accessible
      accessibilityLabel={t('rating.label', { value: rating.value.toFixed(1), count: rating.count, source: rating.source })}
    >
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Icon key={n} name="star" size={16} fill={n <= filled} color={colors.warning} />
        ))}
      </View>
      <Text variant="body" strong style={styles.tabular}>
        {rating.value.toFixed(1)}
      </Text>
      <Text variant="caption" tone="inkMuted">
        {t('rating.count', { count: rating.count, source: rating.source })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space['1'], flexWrap: 'wrap' },
  inlineTop: { flexDirection: 'row', alignItems: 'flex-start', gap: space['1'] },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space['3'] },
  row: { flexDirection: 'row' },
  thumb: { width: 104, minHeight: 104, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  // `.nb-svc--row .nb-svc__body` 12/16, gap 4; stacked (and `.nb-offer__body`) padding 16, gap 8.
  body: { flex: 1, gap: space['1'], paddingVertical: space['3'], paddingHorizontal: space['4'] },
  stackedBody: { padding: space['4'], gap: space['2'] },
  offerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space['2'] },
  offerEyebrow: { flexShrink: 1 },
  offerBadges: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
  offerActions: { flexDirection: 'row', alignItems: 'center', gap: space['3'], flexWrap: 'wrap', marginTop: space['1'] },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space['2'],
    minHeight: sizes.controlMd,
    paddingLeft: space['4'],
    paddingRight: space['2'],
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  searchInput: { flex: 1, paddingVertical: space['2'] },
  faq: { gap: space['2'] },
  faqHead: { paddingHorizontal: space['4'] },
  box: { borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  faqQ: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space['3'], minHeight: 56, paddingHorizontal: space['4'], paddingVertical: space['3'] },
  faqA: { paddingHorizontal: space['4'], paddingBottom: space['4'] },
  care: {},
  careStep: { flexDirection: 'row', gap: space['3'] },
  careStepGap: { paddingBottom: space['5'] },
  careLine: { position: 'absolute', left: 11, top: 26, bottom: 2, width: 2 },
  careDot: { width: 24, height: 24, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  support: { gap: space['3'], padding: space['4'], borderRadius: radius.lg, borderWidth: 1 },
  supportTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space['2'] },
  supportAsk: { gap: space['2'] },
  // `.nb-ref.nb-mono`: tabular, spaced, semibold brand face on a muted chip (never a system monospace font, D-QA-02).
  ref: { fontFamily: 'Sora-SemiBold', fontVariant: ['tabular-nums'], letterSpacing: 0.6 },
  refRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space['1'] },
  refChip: { paddingVertical: 2, paddingHorizontal: space['2'], borderRadius: radius.xs },
  stars: { flexDirection: 'row', gap: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: space['2'], flexWrap: 'wrap' },
  careText: { flex: 1, gap: 2 },
  supportActions: { flexDirection: 'row', gap: space['2'] },
});

import type { Instrument, InstrumentDetail, LedgerLine } from '@nano/contracts';
import { Redirect, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ApiError } from '../api/client';
import { SignInGate } from '../auth/SignInGate';
import { StyleSheet } from 'react-native';
import { Banner, Button, ListGroup, ListRow, plainText, Skeleton, Text, type GiftCardStatus, type IconName } from '../components';
import { t } from '../i18n';
import { clinicDate, clinicDateLong, clinicDayTime, knownName } from '../i18n/format';
import { OLD_LINK_HREF } from '../navigation/routes';
import { cents, useInstrument } from './queries';
import { FocusPressable } from '../components/press';

/**
 * WAL-01 package row parts from the package name (N-PAY-5): 'Laser · Underarms · 6 sessions' → short 'Laser',
 * detail 'Underarms'; the session count is dropped (the value says it). No detail → null.
 */
export function packageParts(label: string): { short: string; detail: string | null } {
  const parts = label.split(' · ');
  const short = parts[0] ?? label;
  const middle = parts.slice(1).filter((p, i, all) => !(i === all.length - 1 && /^\d+ sessions?$/.test(p)));
  return { short, detail: middle.length ? middle.join(' · ') : null };
}

/** Prepayment title by plan (WAL-01 rows, WAL-14, STF-27): "Booking deposit" / "Paid in full" / "Paying over time". */
export const depositTitle = (plan: 'deposit' | 'full' | 'financed' | undefined) =>
  t(plan === 'full' ? 'dep.title.full' : plan === 'financed' ? 'dep.title.financed' : 'dep.title');

/** One Wallet row (WAL-01): value from the server, never computed here. */
export function InstrumentRow({ instrument: i, zone, onOpen: open }: { instrument: Instrument; zone: string; onOpen: (href: Href) => void }) {
  const value =
    i.status === 'reconciling'
      ? t('wal.reconciling')
      : i.status === 'ended'
        ? t('wal.ended')
        : i.kind === 'package' && i.sessions
          ? t('wal.sessionsLeft', { remaining: i.sessions.remaining, total: i.sessions.total })
          : i.kind === 'membership' && i.status === 'active'
            ? t('walletui.active')
            : i.balanceCents !== null
              ? cents(i.balanceCents)
              : // A buyer sees the value they bought, never the recipient's balance (NG-WP-12).
                i.role === 'sender' && i.gift?.amountCents != null
                ? cents(i.gift.amountCents)
                : undefined;
  const subtitle =
    i.role === 'sender' && i.gift
      ? sentGiftLine(i, zone)
      : i.kind === 'gift_card' && i.last4
        ? `•••• ${i.last4}`
        : i.source === 'legacy'
          ? t('wal.fromOld')
          : i.expiresAt && i.status === 'active'
            ? i.kind === 'package' && packageParts(i.label).detail
              ? `${packageParts(i.label).detail} · ${t('wal.useByLower', { date: clinicDateLong(i.expiresAt, zone) })}`
              : t('wal.useBy', { date: clinicDateLong(i.expiresAt, zone) })
            : // NF-46: a package without a use-by date still names its area.
              (i.kind === 'package' && packageParts(i.label).detail) || undefined;
  const href: Href =
    i.kind === 'package'
      ? (`/wallet/packages/${i.id}` as Href)
      : i.kind === 'gift_card'
        ? (`/wallet/gift-cards/${i.id}` as Href)
        : i.kind === 'membership'
          ? { pathname: '/wallet/membership', params: { id: i.id } }
          : { pathname: '/wallet/credit', params: { id: i.id } };
  return (
    <ListRow
      icon={i.kind === 'package' ? 'package' : i.kind === 'gift_card' ? 'gift' : i.kind === 'membership' ? 'seal-check' : 'wallet'}
      title={i.kind === 'credit' ? t('wal.credit') : i.kind === 'membership' ? t('wal.membership') : i.kind === 'package' ? t('wal.packageTitle', { name: packageParts(i.label).short }) : i.label}
      subtitle={subtitle}
      value={value}
      onPress={() => open(href)}
    />
  );
}


/** Within this of its expiry a package or credit counts as expiring soon (WAL-02/03). */
export const EXPIRING_SOON_MS = 30 * 24 * 3600_000;

/** WAL-03 state from the server's numbers: used up, expired (sessions left past the date), expiring soon, active. */
export function packageState(i: Instrument, now: number): 'active' | 'expiring' | 'expired' | 'used' {
  if (i.sessions && i.sessions.remaining <= 0) return 'used';
  const expiresAt = i.expiresAt ? Date.parse(i.expiresAt) : null;
  if (expiresAt !== null && expiresAt <= now) return 'expired';
  if (expiresAt !== null && expiresAt - now < EXPIRING_SOON_MS) return 'expiring';
  return 'active';
}

/** WP-3: a sent gift's line follows its real delivery state; only a delivered gift says "Sent to {name}". */
export function sentGiftLine(i: Instrument, zone: string): string {
  const g = i.gift!;
  const status = sentGiftStatus(i);
  if (status === 'refunded') return t('wal.giftRefunded', { name: g.recipientName });
  if (status === 'cancelled') return t('wal.giftCancelled', { name: g.recipientName });
  if (status === 'claimed') return t('wal.giftClaimed', { name: g.recipientName });
  if (status === 'scheduled') return g.sendAt ? t('wal.giftScheduled', { date: clinicDayTime(g.sendAt, zone) }) : t('wal.giftFor', { name: g.recipientName });
  if (g.delivery === 'failed') return t('wal.giftFailed', { name: g.recipientName });
  return t('wal.giftSent', { name: g.recipientName });
}

/** The GiftCard badge for the buyer of a gift; a failed text has no badge (its own danger banner says so). */
export function sentGiftStatus(i: Instrument): GiftCardStatus | undefined {
  const g = i.gift;
  if (!g) return undefined;
  // NG-WP-2: "Refunded" only when money actually went back to the buyer; otherwise it was just cancelled.
  if (i.status === 'voided' || g.delivery === 'cancelled') return g.outcome === 'refunded' ? 'refunded' : 'cancelled';
  if (g.claimedAt) return 'claimed';
  if (g.delivery === 'scheduled') return 'scheduled';
  if (g.delivery === 'sent') return 'sent';
  return undefined;
}

/** Inline text link ("Something's wrong with …", "Package terms"): caption 13 semibold in primary (R5-WAL-1), 44 pt target. */
export function HelpLink({ onPress, children }: { onPress: () => void; children: string }) {
  return (
    <FocusPressable accessibilityRole="link" hitSlop={12} onPress={onPress} style={styles.link}>
      <Text variant="caption" strong tone="primary">
        {children}
      </Text>
    </FocusPressable>
  );
}

/** Loads one instrument (owner or the gift's sender); unknown or someone else's → old-link note. */
export function InstrumentGate({ id, children }: { id: string | undefined; children: (detail: InstrumentDetail) => ReactNode }) {
  return (
    <SignInGate>
      <Load id={id}>{children}</Load>
    </SignInGate>
  );
}

function Load({ id, children }: { id: string | undefined; children: (detail: InstrumentDetail) => ReactNode }) {
  const q = useInstrument(id);
  if (q.error instanceof ApiError && q.error.code === 'not_found') return <Redirect href={OLD_LINK_HREF} />;
  if (q.data) return <>{children(q.data)}</>;
  return q.isError ? (
    <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => q.refetch()}>{t('error.retry')}</Button>}>
      {t('error.body')}
    </Banner>
  ) : (
    <Skeleton lines={4} media={false} />
  );
}

/** WAL-02 / WAL-04 ledger lines in whole dollars as the boards draw them ("−$10", "+$50"; D-QA-11, R4-PAY-2). */
const lineValue = (l: LedgerLine) =>
  l.amountCents !== null ? `${l.amountCents > 0 ? '+' : '−'}${cents(Math.abs(l.amountCents))}` : `${l.sessions! > 0 ? '+' : '−'}${Math.abs(l.sessions!)}`;

const lineSign = (l: LedgerLine) => (l.amountCents ?? l.sessions ?? 0);

/**
 * Ledger lines with references (WALT 08); the balance above them is the server's sum of these. WAL-02/04: plus / minus
 * icon by sign, "12 Sep · NB-19877" (year only outside this year). `sessions` (WAL-03 "Used"): newest-first lines read
 * "Session 3", "Session 2"… counted from the oldest, with the date and no value.
 */
export function LedgerLines({ lines, zone, header = t('wal.historyTitle'), icon, sessions }: { lines: LedgerLine[]; zone: string; header?: string; icon?: IconName; sessions?: boolean }) {
  if (!lines.length) return null;
  return (
    <ListGroup header={header}>
      {lines.map((l, i) => (
        <ListRow
          key={`${l.createdAt}-${i}`}
          icon={icon ?? (lineSign(l) > 0 ? 'plus' : 'minus')}
          title={sessions ? t('pkg.session', { n: lines.length - i }) : l.label}
          subtitle={
            sessions
              ? l.professional
                ? t('wal.dateWith', { date: clinicDate(l.createdAt, zone), name: knownName(l.professional) })
                : clinicDate(l.createdAt, zone)
              : // WAL-02/04: a redemption names its treatment ("Laser Hair Removal · 28 Aug"); other lines keep the reference.
                l.treatment
                ? `${l.treatment} · ${clinicDate(l.createdAt, zone)}`
                : [clinicDate(l.createdAt, zone), l.reference].filter(Boolean).join(' · ')
          }
          value={sessions ? undefined : lineValue(l)}
          chevron={false}
        />
      ))}
    </ListGroup>
  );
}

/**
 * Terms as a text link that opens the server's terms in place (WP-16, D-N12-F3): there is no package-terms help
 * article to link to, and the terms are per package.
 */
export function Terms({ terms, label = t('wal.terms') }: { terms: string[]; label?: string }) {
  const [open, setOpen] = useState(false);
  if (!terms.length) return null;
  return (
    <>
      <FocusPressable accessibilityRole="button" accessibilityState={{ expanded: open }} hitSlop={12} onPress={() => setOpen((o) => !o)} style={styles.link}>
        <Text variant="caption" strong tone="primary">
          {label}
        </Text>
      </FocusPressable>
      {open ? (
        <ListGroup>
          {terms.map((line) => (
            <ListRow key={line} title={plainText(line)} chevron={false} />
          ))}
        </ListGroup>
      ) : null}
    </>
  );
}

export const shown = (i: Instrument) => (i.balanceCents !== null ? cents(i.balanceCents) : i.status === 'reconciling' ? t('wal.reconciling') : '');

const styles = StyleSheet.create({
  link: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
});

import type { Package } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { Badge, Banner, Button, ListGroup, ListRow, OptionRow, plainText, Screen, Skeleton, Text } from '../../components';
import { newIdempotencyKey } from '../../booking/visits';
import { ContentGate } from '../../content/ContentGate';
import { usePackages } from '../../content/queries';
import { t } from '../../i18n';
import { createOrder } from '../../payments/checkout';
import { cents } from '../../payments/queries';

/** `/wallet/buy-package` — WAL-07 (WALT 05). Prices, savings and validity come from the server's package list. */
export default function BuyPackage() {
  const packages = usePackages();
  return (
    <>
      <Stack.Screen options={{ title: t('buy.title') }} />
      <SignInGate>
        <ContentGate query={packages} skeleton={<Screen topInset={false}><Skeleton lines={4} media={false} /></Screen>}>
          {(list) => <Choose list={list} />}
        </ContentGate>
      </SignInGate>
    </>
  );
}

function Choose({ list }: { list: Package[] }) {
  const router = useRouter();
  const { session } = useAuth();
  const live = list.filter((p) => p.status === 'live');
  const [chosen, setChosen] = useState<string | null>(live[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [keys] = useState(() => new Map<string, string>());
  const pkg = list.find((p) => p.id === chosen);

  async function go() {
    if (!pkg) return;
    setBusy(true);
    setFailed(false);
    try {
      const key = keys.get(pkg.id) ?? (keys.set(pkg.id, newIdempotencyKey()), keys.get(pkg.id)!);
      const order = await createOrder(session, { kind: 'package', packageId: pkg.id }, key);
      router.push({ pathname: '/pay/method', params: { order: order.id } });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      topInset={false}
      footer={
        <Button size="lg" fullWidth loading={busy} disabled={!pkg} onPress={go}>
          {t('buy.continue')}
        </Button>
      }
    >
      <Text variant="body" tone="inkMuted">
        {t('buy.body')}
      </Text>
      <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={t('buy.title')}>
        {list.map((p) => {
          const on = p.id === chosen;
          const live = p.status === 'live';
          const sub = [
            p.regularCents && p.regularCents > p.priceCents ? t('buy.saves', { amount: cents(p.regularCents - p.priceCents) }) : null,
            p.validityMonths ? t('buy.within', { months: p.validityMonths }) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          // WAL-07 (NG-WP-other b): nb-provider radio rows; "Back soon" is the caption, the price stays, the row is disabled.
          return (
            <OptionRow
              key={p.id}
              title={p.name}
              caption={live ? (sub ? sub.charAt(0).toUpperCase() + sub.slice(1) : null) : t('buy.backSoon')}
              value={cents(p.priceCents)}
              selected={on}
              disabled={!live}
              onPress={() => setChosen(p.id)}
            />
          );
        })}
      </View>
      <ListGroup>
        <ListRow icon="calendar-check" title={t('buy.howTitle')} subtitle={t('buy.howSub')} chevron={false} />
        {/* WP-16: a link row; it opens the chosen package's own terms in place (D-N12-F3). */}
        <ListRow icon="info" title={t('pkg.terms')} subtitle={t('buy.termsSub')} onPress={pkg?.terms.length ? () => setTermsOpen((o) => !o) : undefined} />
      </ListGroup>
      {termsOpen && pkg?.terms.length ? (
        <ListGroup header={t('pkg.terms')}>
          {pkg.terms.map((line) => (
            <ListRow key={line} title={plainText(line)} chevron={false} />
          ))}
        </ListGroup>
      ) : null}
      {/* R5-DS-9: WAL-07 draws the Sample badge and its line after the info group (only sample packages show it). */}
      {list.some((p) => p.sample) ? (
        <View style={styles.inline}>
          <Badge tone="sample">{t('badge.sample')}</Badge>
          <Text variant="caption" tone="inkMuted" style={styles.flex}>
            {t('buy.samplePrices')}
          </Text>
        </View>
      ) : null}
      {failed ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { gap: space['2'] },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space['2'] },
});

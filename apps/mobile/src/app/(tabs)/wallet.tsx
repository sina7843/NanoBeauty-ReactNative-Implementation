import { space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { setReturnTo } from '../../auth/flow';
import { Banner, Button, CreditRow, EmptyState, IconButton, ListGroup, ListRow, Screen, Skeleton, Text } from '../../components';
import { t } from '../../i18n';
import { clinicDateLong, moneyExact, savedAtLabel } from '../../i18n/format';
import { depositTitle, InstrumentRow, shown } from '../../payments/InstrumentView';
import { useDeposits, useWallet } from '../../payments/queries';
import { useSettings } from '../../settings/useSettings';
import { FocusPressable } from '../../components/press';

/** WAL-01 (full, reconciling, offline, empty, guest). Only server-confirmed balances; never a local guess. */
export default function Wallet() {
  const router = useRouter();
  const { status } = useAuth();
  return (
    // Account is in the header in every state, guest included (WAL-01 guest), as on the other tabs.
    // WAL-01 (v1.4) content gap 10 (R5-DS-7).
    <Screen tabbed gap={10} title={t('wal.title')} trailing={<IconButton icon="user-circle" label={t('nav.account')} variant="tonal" onPress={() => router.push('/account')} />}>
      {status === 'guest' ? (
        <EmptyState
          icon="wallet"
          title={t('wal.your')}
          actions={
            <>
              <Button
                fullWidth
                onPress={() => {
                  setReturnTo('/wallet');
                  router.push('/auth/phone');
                }}
              >
                {t('home.signIn')}
              </Button>
              <Button variant="secondary" fullWidth icon="gift" onPress={() => router.push('/wallet/gift/design')}>
                {t('wal.sendGift')}
              </Button>
            </>
          }
        >
          {t('wal.guest.body')}
        </EmptyState>
      ) : status === 'signedIn' ? (
        <SignedIn />
      ) : null}
    </Screen>
  );
}

function SignedIn() {
  const router = useRouter();
  const wallet = useWallet();
  const deposits = useDeposits();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const actions = (
    <View style={styles.actions}>
      <View style={styles.flex}>
        <Button variant="secondary" icon="package" fullWidth fit onPress={() => router.push('/wallet/buy-package')}>
          {t('wal.buyPackage')}
        </Button>
      </View>
      <View style={styles.flex}>
        <Button variant="secondary" icon="gift" fullWidth fit onPress={() => router.push('/wallet/gift/design')}>
          {t('wal.sendGiftShort')}
        </Button>
      </View>
    </View>
  );
  if (!wallet.data) {
    return wallet.isError ? (
      <>
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => wallet.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
        {actions}
      </>
    ) : (
      <Skeleton lines={4} media={false} />
    );
  }
  const { data, source, savedAt } = wallet.data;
  const owned = data.instruments.filter((i) => i.role === 'owner');
  const credits = owned.filter((i) => i.kind === 'credit');
  // Deposits (NANO-16) aren't generic rows: WAL-01 "Booking deposit" rows (unused, or an e-Transfer waiting) → WAL-14.
  // NF-46: packages before gift cards, as on WAL-01 c06 (stable sort keeps the server order otherwise).
  const others = owned.filter((i) => i.kind !== 'credit' && i.kind !== 'deposit').sort((a, b) => Number(b.kind === 'package') - Number(a.kind === 'package'));
  const unused = (deposits.data?.deposits ?? []).filter((d) => d.status === 'unused');
  const pending = deposits.data?.pending ?? null;
  const depositRows = (
    <>
      {unused.map((d) => (
        <ListRow
          key={d.id}
          icon="hand-coins"
          title={depositTitle(d.plan)}
          subtitle={d.serviceLabel ? t('dep.rowUnused', { treatment: d.serviceLabel }) : t('dep.status.unused')}
          value={moneyExact(d.amountCAD)}
          onPress={() => router.push({ pathname: '/wallet/deposits/[id]', params: { id: d.id } })}
        />
      ))}
      {pending ? (
        <ListRow
          icon="hourglass-medium"
          title={depositTitle(pending.plan)}
          subtitle={t('dep.rowPending')}
          value={moneyExact(pending.amountCAD)}
          onPress={() => router.push({ pathname: '/wallet/deposits/[id]', params: { id: pending.reference } })}
        />
      ) : null}
    </>
  );
  const sent = data.instruments.filter((i) => i.role === 'sender');
  const open = (href: Href) => router.push(href);
  // NF-45: "the main list rendered" (deposit rows or owned instruments) decides the history row and the balance-help link.
  const listed = !!(owned.length || pending || unused.length);
  const history = <ListRow icon="receipt" title={t('wal.history')} onPress={() => router.push('/wallet/history')} />;
  return (
    <>
      {source === 'cache' ? (
        <Banner tone="offline" title={t('wal.offline')}>
          {t('wal.asOf', { time: savedAtLabel(savedAt, zone) })}
        </Banner>
      ) : null}
      {/* WAL-01 reconciling: the CreditRow carries the note; the banner explains a "Checking" row only when no credit row does. */}
      {others.some((i) => i.status === 'reconciling') && !credits.some((i) => i.status === 'reconciling' || i.balanceCents === null) ? (
        <Banner tone="info" title={t('wal.reconciling')}>
          {t('wal.reconcilingNote')}
        </Banner>
      ) : null}
      {/* WP-7: clinic credit is the CreditRow panel (never bank-card styling); it opens WAL-02. */}
      {credits.map((i) => (
        <FocusPressable key={i.id} accessibilityRole="button" accessibilityLabel={`${t('wal.credit')}, ${shown(i)}`} onPress={() => open({ pathname: '/wallet/credit', params: { id: i.id } })}>
          <CreditRow
            available={(i.balanceCents ?? 0) / 100}
            reconciling={i.status === 'reconciling' || i.balanceCents === null}
            expires={i.expiresAt && i.status === 'active' ? clinicDateLong(i.expiresAt, zone) : undefined}
          />
        </FocusPressable>
      ))}
      {listed ? (
        <ListGroup>
          {depositRows}
          {others.map((i) => (
            <InstrumentRow key={i.id} instrument={i} zone={zone} onOpen={open} />
          ))}
          {history}
        </ListGroup>
      ) : (
        <EmptyState icon="wallet" title={t('wal.empty.title')}>
          {t('wal.empty.body')}
        </EmptyState>
      )}
      {sent.length ? <ListGroup header={t('wal.sentGifts')}>{sent.map((i) => <InstrumentRow key={i.id} instrument={i} zone={zone} onOpen={open} />)}</ListGroup> : null}
      {/* WAL-01 empty: just the empty state and the two buttons; receipts stay reachable while sent gifts have them. */}
      {!listed && sent.length ? <ListGroup>{history}</ListGroup> : null}
      {actions}
      {listed ? (
        <FocusPressable accessibilityRole="link" hitSlop={12} onPress={() => router.push('/wallet/help')} style={styles.link}>
          <Text variant="caption" strong tone="primary">
            {t('wal.help')}
          </Text>
        </FocusPressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: space['2'] },
  link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
});

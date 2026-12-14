import { space } from '@nano/design-tokens';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useConsentHistory } from '../../account/queries';
import { useAuth } from '../../auth/AuthProvider';
import { SignInGate } from '../../auth/SignInGate';
import { ListGroup, ListRow, Screen, Skeleton, Switch, Text, useToast } from '../../components';
import { t } from '../../i18n';
import { clinicDate, clinicDateTime } from '../../i18n/format';
import { useSettings } from '../../settings/useSettings';

/** `/account/privacy` — ACC-06 privacy hub: choices, consent history (PRIV 02), export and deletion. */
export default function Privacy() {
  return (
    <>
      <Stack.Screen options={{ title: t('priv.title') }} />
      <Screen topInset={false}>
        <SignInGate>
          <Hub />
        </SignInGate>
      </Screen>
    </>
  );
}

function Hub() {
  const router = useRouter();
  const { me, session, refreshMe } = useAuth();
  const toast = useToast();
  const [savingUsage, setSavingUsage] = useState(false);
  const usage = me?.consents.find((c) => c.purpose === 'analytics')?.granted ?? false;
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const [showHistory, setShowHistory] = useState(false);
  const history = useConsentHistory(showHistory);
  const terms = me?.consents.find((c) => c.purpose === 'terms' && c.granted);
  const offers = me?.consents.find((c) => c.purpose === 'marketing')?.granted ?? false;
  const purpose = { terms: t('priv.purpose.terms'), transactional: t('priv.purpose.transactional'), marketing: t('priv.purpose.marketing'), analytics: t('priv.purpose.analytics') };

  return (
    <>
      {/* ACC-06: the intro is body in ink (R5-ACC-5). */}
      <Text variant="body">
        {t('priv.body')}
      </Text>
      <ListGroup header={t('priv.choices')}>
        <ListRow
          icon="list-checks"
          title={t('priv.consents')}
          subtitle={
            terms
              ? t('priv.consentsSub', { version: terms.version, date: clinicDate(terms.recordedAt, zone), offers: offers ? t('priv.on') : t('priv.off') })
              : t('priv.consentsNone')
          }
          chevron={false}
          onPress={() => setShowHistory((v) => !v)}
        />
        <ListRow icon="bell" title={t('acc.notifications')} onPress={() => router.push('/account/notifications')} />
      </ListGroup>
      {/* Spec 4 "Usage" analytics: off until the person turns it on; never names, numbers or what they wrote. */}
      <Switch
        label={t('priv.usage')}
        detail={t('priv.usageSub')}
        value={usage}
        disabled={savingUsage}
        onValueChange={async (granted) => {
          setSavingUsage(true);
          try {
            await session.authed('/v1/me/consents/analytics', { method: 'PUT', body: { granted } });
            await refreshMe();
          } catch {
            toast({ tone: 'warning', message: t('error.body') });
          } finally {
            setSavingUsage(false);
          }
        }}
      />
      {showHistory ? (
        <View style={styles.history} accessibilityLabel={t('priv.history')}>
          <Text variant="label">{t('priv.history')}</Text>
          {history.data ? (
            history.data.map((c, i) => (
              <Text key={`${c.recordedAt}-${c.purpose}-${i}`} variant="caption" tone="inkMuted">
                {`${purpose[c.purpose]} · ${c.granted ? t('priv.granted') : t('priv.withdrawn')} · ${c.version} · ${clinicDateTime(c.recordedAt, zone)}`}
              </Text>
            ))
          ) : (
            <Skeleton lines={2} media={false} />
          )}
        </View>
      ) : null}
      {/* ACC-06 (NG-WP-other g): Request a copy, then Privacy policy; Delete my account in its own group. */}
      <ListGroup header={t('priv.data')}>
        <ListRow icon="receipt" title={t('priv.export')} onPress={() => router.push('/account/data-request')} />
        <ListRow icon="receipt" title={t('priv.policy')} onPress={() => router.push('/legal/privacy')} />
      </ListGroup>
      <ListGroup>
        <ListRow icon="trash" title={t('priv.delete')} destructive onPress={() => router.push('/account/delete')} />
      </ListGroup>
    </>
  );
}

const styles = StyleSheet.create({
  history: { gap: space['1'], paddingHorizontal: space['4'] },
});

import { space } from '@nano/design-tokens';
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useInbox } from '../../account/queries';
import { useAuth } from '../../auth/AuthProvider';
import { useVisits } from '../../booking/visits';
import { Banner, Button, IconButton, Logo, Screen } from '../../components';
import { useHomeContent } from '../../content/queries';
import { GuestHome } from '../../home/GuestHome';
import { MemberHome, signedInOffline } from '../../home/MemberHome';
import { t } from '../../i18n';
import { useIsOnline } from '../../lib/network';
import { useSettings } from '../../settings/useSettings';

/**
 * Home: HOM-01 for guests (`GuestHome`, the Main board) and HOM-02 when signed in (`MemberHome`, which also covers the
 * old HOM-03). Both read the one `GET /v1/content/home` call (HOME-SPEC §5); this file keeps the shared chrome.
 */
export default function Home() {
  const router = useRouter();
  const online = useIsOnline();
  const { status } = useAuth();
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  // NG-FE-other i: the Main "Link not found" note has no dismiss X; it clears when Home loses focus.
  const navigation = useNavigation();
  useFocusEffect(
    useCallback(
      () => () => {
        if (notice) navigation.setParams({ notice: undefined } as never);
      },
      [notice, navigation],
    ),
  );
  const home = useHomeContent();
  const bootstrap = useSettings().data?.data;
  const zone = bootstrap?.clinic.timezone ?? 'America/Vancouver';
  const signedIn = status === 'signedIn';
  const visitsSavedAt = useVisits().data?.savedAt;
  const unread = useInbox().data?.unread ?? 0;

  const offlineBanner =
    online === false ? (
      <Banner tone="offline" title={t('offline.title')}>
        {signedIn ? signedInOffline(visitsSavedAt, zone) : t('home.offlineBody')}
      </Banner>
    ) : null;

  return (
    <Screen
      tabbed
      // Content gaps per board: Main 28 between sections, HOM-02 24 (v1.4).
      gap={signedIn ? space['6'] : 28}
      fab={
        signedIn ? (
          <Button icon="calendar-plus" onPress={() => router.push('/book/service')}>
            {t('home.bookShort')}
          </Button>
        ) : undefined
      }
    >
      <View style={styles.header}>
        <Logo height={signedIn ? 30 : 38} />
        {signedIn ? (
          // HOM-02: Messages (dot while something is unread), then Account.
          <View style={styles.headerActions}>
            <IconButton icon="bell" label={t('inbox.title')} badge={unread > 0} onPress={() => router.push('/account/inbox')} />
            <IconButton icon="user-circle" label={t('nav.account')} variant="tonal" onPress={() => router.push('/account')} />
          </View>
        ) : status === 'guest' ? (
          // Guests browse freely (AUTH 01); sign-in is offered, never forced.
          <Button variant="tertiary" size="sm" onPress={() => router.push('/auth/phone')}>
            {t('home.signIn')}
          </Button>
        ) : null}
      </View>

      {/* Guest Main keeps the offline banner above the hero; signed in it follows the greeting (HOM-02 offline). */}
      {signedIn ? null : offlineBanner}
      {notice === 'oldlink' ? (
        <Banner tone="info" title={t('link.notFound.title')}>
          {t('link.notFound.body')}
        </Banner>
      ) : null}

      {signedIn ? (
        <MemberHome home={home} bootstrap={bootstrap} online={online} offlineBanner={offlineBanner} />
      ) : (
        // Main board: a shallow crop while a banner (offline, old link) takes the room.
        <GuestHome home={home} bootstrap={bootstrap} compactHero={online === false || notice === 'oldlink'} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space['2'] },
  headerActions: { flexDirection: 'row', gap: space['1'] },
});

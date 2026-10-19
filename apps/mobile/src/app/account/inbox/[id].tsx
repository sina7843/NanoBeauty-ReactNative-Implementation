import { useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { ApiError } from '../../../api/client';
import { SignInGate } from '../../../auth/SignInGate';
import { useInboxItem } from '../../../account/queries';
import { AppointmentPass, Banner, Button, Screen, Skeleton, Text } from '../../../components';
import { findVisit, passStatus, useVisits } from '../../../booking/visits';
import { t } from '../../../i18n';
import { clinicDay, clinicDayTimeShort, clinicTime } from '../../../i18n/format';
import { inboxIcon } from '../../../account/inbox';
import { OLD_LINK_HREF } from '../../../navigation/routes';
import { useSettings } from '../../../settings/useSettings';

/** `/account/inbox/[id]` — ACC-05. Opening a message marks it read on the server. */
export default function Message() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      {/* ACC-05: no header title; iOS back reads "Messages". */}
      <Stack.Screen options={{ title: '' }} />
      <Screen topInset={false}>
        <SignInGate>
          <Detail id={id} />
        </SignInGate>
      </Screen>
    </>
  );
}

function Detail({ id }: { id: string | undefined }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const item = useInboxItem(id);
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const read = !!item.data;
  // ACC-05 (NG-WP-other i): a message about a visit shows that visit's compact pass and its two actions.
  const visitId = /^\/visits\/([A-Za-z0-9_-]+)$/.exec(item.data?.href ?? '')?.[1];
  const visits = useVisits();
  const visit = visitId ? findVisit(visits.data?.data, visitId) : undefined;
  const upcoming = !!visit && !!visits.data?.data.upcoming.some((v) => v.id === visit.id);
  useEffect(() => {
    if (read) queryClient.invalidateQueries({ queryKey: ['inbox'], exact: true });
  }, [read, queryClient]);

  if (item.error instanceof ApiError && item.error.code === 'not_found') return <Redirect href={OLD_LINK_HREF} />;
  if (!item.data) {
    return item.isError ? (
      <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => item.refetch()}>{t('error.retry')}</Button>}>
        {t('error.body')}
      </Banner>
    ) : (
      <Skeleton lines={3} media={false} />
    );
  }
  const m = item.data;
  return (
    <>
      <Text variant="caption" tone="inkMuted">
        {clinicDayTimeShort(m.createdAt, zone)}
      </Text>
      <Text variant="titleLg" accessibilityRole="header">
        {m.title}
      </Text>
      <Text variant="bodyLg">{m.body}</Text>
      {/* A message that links to itself (NTF-10 "Read the reply") has no button here (NG-WP-4). */}
      {visit && upcoming ? (
        <>
          <AppointmentPass
            compact
            service={visit.serviceName}
            date={clinicDay(visit.startsAt, zone)}
            time={clinicTime(visit.startsAt, zone)}
            provider={visit.professional}
            status={passStatus(visit)}
            eyebrow={t('pass.upcoming')}
            onPress={() => router.push(`/visits/${visit.id}` as Href)}
          />
          <Button variant="secondary" icon="calendar-check" fullWidth onPress={() => router.push({ pathname: '/care/[visitId]', params: { visitId: visit.id, back: t('inbox.title') } })}>
            {t('inbox.prep')}
          </Button>
          <Button variant="tertiary" fullWidth onPress={() => router.push(`/visits/${visit.id}` as Href)}>
            {t('inbox.change')}
          </Button>
        </>
      ) : m.href && m.hrefLabel && m.href !== `/account/inbox/${m.id}` ? (
        <Button variant="secondary" icon={inboxIcon(m.href)} fullWidth onPress={() => router.push(m.href as Href)}>
          {m.hrefLabel}
        </Button>
      ) : null}
    </>
  );
}

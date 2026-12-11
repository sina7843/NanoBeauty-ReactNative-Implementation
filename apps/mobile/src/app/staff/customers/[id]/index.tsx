import { customerProfileSchema } from '@nano/contracts';
import { DepositsSection } from '../../../../staff/DepositsSection';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '../../../../auth/AuthProvider';
import { Banner, Button, ListGroup, ListRow, Skeleton, Text, type IconName } from '../../../../components';
import { en } from '../../../../i18n/en';
import { t, type StringKey } from '../../../../i18n';
import { clinicDate, clinicDayTimeShort } from '../../../../i18n/format';
import { useSettings } from '../../../../settings/useSettings';
import { useStaffQuery } from '../../../../staff/api';
import { humanize } from '../../../../staff/readable';
import { StaffScreen } from '../../../../staff/StaffScreen';

/** Visit status in words ("Completed", not "completed"); unknown values are humanized, never shown raw (ST-19). */
const statusWord = (s: string) => (`status.${s}` in en ? t(`status.${s}` as StringKey) : humanize(s));
/** Value row icon per kind of value (gift card, package, credit). */
const valueIcon = (label: string): IconName => (/gift/i.test(label) ? 'gift' : /session|package|×/i.test(label) ? 'package' : 'wallet');

/**
 * `/staff/customers/[id]` — STF-27: name, contact, Visits (next + past count), Value (with icons), Contact (Messages,
 * Account), then the clinical-notes caption (N-STF-20). A possible old-app match is a warning banner (NG-ST-24 d).
 */
export default function CustomerProfile() {
  const router = useRouter();
  const { me } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const settings = useSettings();
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const profile = useStaffQuery(['customer', id], `/v1/staff/customers/${id}`, customerProfileSchema, !!id);
  const [now] = useState(() => Date.now());
  const p = profile.data;
  const next = p?.visits.filter((v) => Date.parse(v.at) > now && !['cancelled', 'noshow', 'completed'].includes(v.status)).at(-1);
  const past = p?.visits.filter((v) => Date.parse(v.at) <= now) ?? [];
  const seesInbox = !!me?.permissions.includes('inbox.manage');
  return (
    <StaffScreen title={t('cust.title')} back={{ to: '/staff/customers', label: t('stf.customers') }}>
      {p ? (
        <>
          <Text variant="titleLg">{p.name ?? p.phone}</Text>
          <Text variant="caption" tone="inkMuted">
            {[p.phone, p.email, t('cust.since', { date: clinicDate(p.since, tz) })].filter(Boolean).join(' · ')}
          </Text>
          {p.openMatchCase && me?.permissions.includes('accountMatch.resolve') ? (
            <Banner
              tone="warning"
              title={t('cust.matchTitle')}
              action={
                <Button variant="secondary" size="sm" onPress={() => router.push(`/staff/customers/${p.id}/match?case=${p.openMatchCase!.id}` as Href)}>
                  {t('cust.checkTheMatch')}
                </Button>
              }
            >
              {t('cust.matchBody')}
            </Banner>
          ) : null}
          {/* NANO-16 STF-27 "Deposits": unused deposits (→ STF-25 kind=deposit) and e-Transfers waiting (→ STF-44). */}
          <DepositsSection profile={p} tz={tz} onChanged={() => profile.refetch()} />
          <ListGroup header={t('cust.visits')} footer={!next && !p.pastVisitCount ? t('cust.noVisits') : undefined}>
            {next ? <ListRow icon="calendar-check" title={t('cust.next', { service: next.service })} subtitle={[clinicDayTimeShort(next.at, tz), next.professional].filter(Boolean).join(' · ')} chevron={false} /> : null}
            {p.pastVisitCount > 0 ? (
              <ListRow
                icon="clock-counter-clockwise"
                title={t('cust.pastVisits')}
                value={String(p.pastVisitCount)}
                subtitle={past[0] ? [past[0].service, clinicDate(past[0].at, tz), statusWord(past[0].status)].join(' · ') : undefined}
                chevron={false}
              />
            ) : null}
          </ListGroup>
          <ListGroup header={t('cust.value')} footer={p.value.length ? undefined : t('redeem.none')}>
            {p.value.map((v) => (
              <ListRow key={v.id} icon={valueIcon(v.label)} title={v.label} value={v.value} chevron={false} />
            ))}
          </ListGroup>
          <ListGroup header={t('cust.contact')}>
            {p.lastMessage ? (
              // R5-DEV-3: Messages opens that client's last thread (STF-30).
              <ListRow
                icon="chat-circle-text"
                title={t('cust.messages')}
                subtitle={t('cust.lastMessageSub', { text: p.lastMessage })}
                onPress={seesInbox && p.lastMessageId ? () => router.push(`/staff/inbox/${p.lastMessageId}` as Href) : undefined}
                chevron={seesInbox && !!p.lastMessageId}
              />
            ) : null}
            <ListRow icon="user-circle" title={t('cust.account')} subtitle={[t('cust.appAccount'), p.offers ? t('cust.offersOn') : t('cust.offersOff')].join(' · ')} chevron={false} />
          </ListGroup>
          <Text variant="caption" tone="inkMuted">
            {t('cust.clinicalNotes')}
          </Text>
        </>
      ) : profile.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => profile.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={6} media={false} />
      )}
    </StaffScreen>
  );
}

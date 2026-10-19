import { customerRowSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Badge, Banner, Button, EmptyState, ListGroup, ListRow, SearchField, Skeleton, Text } from '../../../components';
import { t } from '../../../i18n';
import { clinicDate } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { useStaffQuery } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';

/**
 * `/staff/customers` — STF-26 (results / none): "{n} results", rows "(604) 555-0199 · last visit 20 Sep" in the
 * clinic's zone, "Check match" when an old-app record may be theirs (N-STF-19, NG-ST-24 d). Phone numbers are masked.
 */
export default function Customers() {
  const router = useRouter();
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const [q, setQ] = useState('');
  const list = useStaffQuery(['customers', q], `/v1/staff/customers?q=${encodeURIComponent(q.trim())}`, z.array(customerRowSchema));
  return (
    <StaffScreen title={t('stf.customers')}>
      <SearchField value={q} onChangeText={setQ} placeholder={t('cust.search')} />
      {list.data ? (
        list.data.length ? (
          <>
            {q.trim() ? (
              <Text variant="overline" tone="inkMuted">
                {t('cust.results', { count: list.data.length })}
              </Text>
            ) : null}
            <ListGroup>
              {list.data.map((c) => (
                <View key={c.id}>
                  <ListRow
                    title={c.name ?? c.phone}
                    subtitle={[c.name ? c.phone : null, c.lastVisit ? t('cust.lastVisit', { date: clinicDate(c.lastVisit, tz) }) : null].filter(Boolean).join(' · ')}
                    onPress={() => router.push(`/staff/customers/${c.id}` as Href)}
                  />
                  {c.match === 'check' ? (
                    <View style={styles.badge}>
                      <Badge tone="warning">{t('cust.checkMatch')}</Badge>
                    </View>
                  ) : null}
                </View>
              ))}
            </ListGroup>
          </>
        ) : (
          <EmptyState icon="magnifying-glass" title={t('cust.none')}>
            {t('cust.noneBody')}
          </EmptyState>
        )
      ) : list.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => list.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({ badge: { alignItems: 'flex-start', paddingHorizontal: space['4'], paddingBottom: space['2'] } });

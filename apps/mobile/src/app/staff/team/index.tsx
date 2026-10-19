import { ROLES, teamMemberSchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../../auth/AuthProvider';
import { Badge, Banner, Button, Chip, ListGroup, ListRow, RoleBadge, Skeleton, Text, TextField, useToast } from '../../../components';
import { clinicDate } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { t } from '../../../i18n';
import { problemOf, useStaffQuery, problemText } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';

/** `/staff/team` — STF-13: who has access, their roles, and invites (Owner only, D34). */
export default function Team() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const q = useStaffQuery(['team'], '/v1/staff/team', z.array(teamMemberSchema));
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const [inviting, setInviting] = useState(false);
  const [phone, setPhone] = useState('');
  const [roles, setRoles] = useState<string[]>(['Front desk']);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function invite() {
    setBusy(true);
    setError(undefined);
    try {
      const res = await session.authed('/v1/staff/team/invites', { method: 'POST', body: { phone, roles } });
      queryClient.setQueryData(['staff', 'team'], z.array(teamMemberSchema).parse(res.body));
      setInviting(false);
      setPhone('');
      toast({ tone: 'success', message: t('team.invited') });
    } catch (e) {
      // The server's own sentence ("This person already has access. Change their roles instead.", NG-ST-13).
      const p = problemOf(e);
      setError(p.message ?? (p.kind === 'invalid' ? t('aut.phone.invalid') : problemText(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <StaffScreen
      title={t('team.title')}
      tabletFooter
      footer={
        inviting ? undefined : (
          <Button icon="plus" fullWidth onPress={() => setInviting(true)}>
            {t('team.invite')}
          </Button>
        )
      }
    >
      <Text variant="body" tone="inkMuted">
        {t('team.intro')}
      </Text>
      {q.data ? (
        <ListGroup>
          {q.data.map((m) => (
            <View key={m.id}>
              <ListRow
                title={m.name ?? m.phoneMasked}
                subtitle={[m.name ? m.phoneMasked : null, m.status === 'invited' && m.invitedAt ? t('team.invitedOn', { date: clinicDate(m.invitedAt, zone) }) : null].filter(Boolean).join(' · ') || undefined}
                onPress={() => router.push(`/staff/team/${encodeURIComponent(m.id)}` as Href)}
              />
              {/* STF-13: RoleBadge per role; an invite reads "Invited" in warning (N-STF-14). */}
              <View style={styles.badge}>
                {m.status === 'invited' ? <Badge tone="warning">{t('team.invited')}</Badge> : m.status === 'removed' ? <Badge tone="neutral">{t('team.removed')}</Badge> : null}
                {(m.status === 'removed' ? [] : m.roles).map((r) => (
                  <RoleBadge key={r} role={r} />
                ))}
              </View>
            </View>
          ))}
        </ListGroup>
      ) : q.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => q.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={4} media={false} />
      )}
      <ListGroup header={t('team.roles')}>
        {ROLES.map((r) => (
          <ListRow key={r} title={r} subtitle={t(`team.role.${r}`)} chevron={false} />
        ))}
      </ListGroup>
      {inviting ? (
        <View style={styles.form}>
          <TextField label={t('team.invitePhone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={error} />
          <Text variant="label">{t('team.rolesHeader')}</Text>
          <View style={styles.chips}>
            {ROLES.map((r) => (
              <Chip key={r} selected={roles.includes(r)} onPress={() => setRoles((cur) => (cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r]))}>
                {r}
              </Chip>
            ))}
          </View>
          <Text variant="caption" tone="inkMuted">
            {t('team.inviteNote')}
          </Text>
          <Button loading={busy} disabled={!roles.length || phone.trim().length < 7} onPress={invite}>
            {t('team.inviteSend')}
          </Button>
        </View>
      ) : null}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', flexWrap: 'wrap', gap: space['1'], paddingHorizontal: space['4'], paddingBottom: space['2'] },
  form: { gap: space['3'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});

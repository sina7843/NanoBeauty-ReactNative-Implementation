import { permissionSchema } from '@nano/contracts';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { Button, PermissionNotice, useToast } from '../../components';
import { t } from '../../i18n';
import { permissionPhrase, problemText } from '../../staff/api';
import { StaffScreen } from '../../staff/StaffScreen';

/**
 * `/staff/denied?permission=` — STF-14. Only a real missing permission lands here (ST-7); the server is the authority.
 * "Ask an admin" (R5-DEV-11) sends an access request: the server audits it and pushes it to the Owner(s); one a day
 * per person and permission. The toast says only what the server confirmed.
 */
export default function Denied() {
  const router = useRouter();
  const toast = useToast();
  const { me, session } = useAuth();
  const [asking, setAsking] = useState(false);
  const { permission, section } = useLocalSearchParams<{ permission?: string; section?: string }>();
  const wanted = permissionSchema.safeParse(permission);
  async function ask() {
    if (!wanted.success) return toast({ tone: 'info', message: t('permission.askHow') });
    if (asking) return;
    setAsking(true);
    try {
      const res = await session.authed('/v1/staff/access-requests', { method: 'POST', body: { permission: wanted.data } });
      const sent = (res.body as { sent?: boolean } | null)?.sent === true;
      toast({ tone: sent ? 'success' : 'info', message: t(sent ? 'permission.asked' : 'permission.askedAlready') });
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setAsking(false);
    }
  }
  // STF-14: the StaffBar keeps the name of the section the person tried to open (N-STF-15).
  return (
    <StaffScreen title={section || t('stf.denied.title')} back={null}>
      <PermissionNotice action={permissionPhrase(permission)} role={me?.roles.join(' + ') || '—'} onAskAdmin={ask} />
      <Button variant="tertiary" fullWidth onPress={() => router.replace('/staff')}>
        {t('stf.denied.back')}
      </Button>
    </StaffScreen>
  );
}

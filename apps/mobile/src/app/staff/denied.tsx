import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { Button, PermissionNotice, useToast } from '../../components';
import { t } from '../../i18n';
import { permissionPhrase } from '../../staff/api';
import { StaffScreen } from '../../staff/StaffScreen';

/**
 * `/staff/denied?permission=` — STF-14. Only a real missing permission lands here (ST-7); the server is the authority.
 * "Ask an admin" says who can change access: there is no access-request API, so nothing is sent.
 */
export default function Denied() {
  const router = useRouter();
  const toast = useToast();
  const { me } = useAuth();
  const { permission, section } = useLocalSearchParams<{ permission?: string; section?: string }>();
  // STF-14: the StaffBar keeps the name of the section the person tried to open (N-STF-15).
  return (
    <StaffScreen title={section || t('stf.denied.title')} back={null}>
      <PermissionNotice action={permissionPhrase(permission)} role={me?.roles.join(' + ') || '—'} onAskAdmin={() => toast({ tone: 'info', message: t('permission.askHow') })} />
      <Button variant="tertiary" fullWidth onPress={() => router.replace('/staff')}>
        {t('stf.denied.back')}
      </Button>
    </StaffScreen>
  );
}

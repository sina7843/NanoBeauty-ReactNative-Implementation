import { useRouter, type Href } from 'expo-router';
import { Button } from '../../../components';
import { t } from '../../../i18n';
import { EntityList } from '../../../staff/EntityList';
import { StaffScreen } from '../../../staff/StaffScreen';
import { startNewDraft } from '../../../staff/useEntityEditor';

/** A new package starts empty in the editor; nobody can buy it until it is published (NG-ST-other e). */
export const NEW_PACKAGE = { name: '', serviceId: null, sessions: 3, priceCents: 10000, regularCents: null, validityMonths: 12, terms: [], visibility: 'live', photo: null };

/** `/staff/packages` — STF-15. */
export default function Packages() {
  const router = useRouter();
  return (
    <StaffScreen
      title={t('stf.packages')}
      tabletFooter
      footer={
        <Button
          icon="plus"
          fullWidth
          onPress={() => {
            startNewDraft('packages', NEW_PACKAGE);
            router.push('/staff/packages/new' as Href);
          }}
        >
          {t('pkg.new')}
        </Button>
      }
    >
      <EntityList
        plural="packages"
        publishPermission="selling.publish"
        searchPlaceholder={t('pkg.search')}
        empty={{ icon: 'package', title: t('pkg.emptyTitle'), body: t('pkg.emptyBody') }}
        archivedNote={t('pkg.archivedNote')}
      />
    </StaffScreen>
  );
}

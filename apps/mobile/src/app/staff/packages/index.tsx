import { useRouter, type Href } from 'expo-router';
import { Button } from '../../../components';
import { t } from '../../../i18n';
import { EntityList } from '../../../staff/EntityList';
import { StaffScreen } from '../../../staff/StaffScreen';
import { NEW_PACKAGE } from '../../../staff/newDrafts';
import { startNewDraft } from '../../../staff/useEntityEditor';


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

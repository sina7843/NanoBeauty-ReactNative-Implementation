import { NEW_PROFESSIONAL } from '../../../staff/newDrafts';
import { useRouter, type Href } from 'expo-router';
import { Button } from '../../../components';
import { t } from '../../../i18n';
import { EntityList } from '../../../staff/EntityList';
import { PRO_FILTERS } from '../../../staff/filters';
import { StaffScreen } from '../../../staff/StaffScreen';
import { startNewDraft } from '../../../staff/useEntityEditor';

/** `/staff/professionals` — STF-21. Hidden people read "Paused" and keep their name on booked visits. */
export default function Professionals() {
  const router = useRouter();
  return (
    <StaffScreen
      title={t('stf.professionals')}
      tabletFooter
      footer={
        <Button
          icon="plus"
          fullWidth
          onPress={() => {
            startNewDraft('professionals', NEW_PROFESSIONAL);
            router.push('/staff/professionals/new' as Href);
          }}
        >
          {t('pro.new')}
        </Button>
      }
    >
      <EntityList plural="professionals" filters={PRO_FILTERS} publishPermission="professionals.publish" searchPlaceholder={t('pro.search')} footnote={t('pro.pausedNote')} />
    </StaffScreen>
  );
}

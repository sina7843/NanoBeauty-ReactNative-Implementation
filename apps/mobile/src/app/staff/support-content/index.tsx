import { NEW_ARTICLE } from '../../../staff/newDrafts';
import { useRouter, type Href } from 'expo-router';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, ListGroup, ListRow } from '../../../components';
import { hoursLabel } from '../../../content/clinic';
import { t } from '../../../i18n';
import { useSettings } from '../../../settings/useSettings';
import { EntityList } from '../../../staff/EntityList';
import { StaffScreen } from '../../../staff/StaffScreen';
import { startNewDraft } from '../../../staff/useEntityEditor';

/** `/staff/support-content` — STF-10 (ADMIN 05): contact details (from Clinic info) and help-hub questions. */
export default function SupportContent() {
  const router = useRouter();
  const { me } = useAuth();
  const data = useSettings().data?.data;
  const canClinic = !!me?.permissions.includes('clinic.manage');
  const toClinic = canClinic ? () => router.push('/staff/settings/clinic') : undefined;
  return (
    <StaffScreen
      title={t('art.listTitle')}
      tabletFooter
      footer={
        <Button
          icon="plus"
          fullWidth
          onPress={() => {
            startNewDraft('articles', NEW_ARTICLE);
            router.push('/staff/support-content/new' as Href);
          }}
        >
          {t('art.new')}
        </Button>
      }
    >
      {data && !data.settings.clinicHours ? (
        <Banner
          tone="warning"
          title={t('art.hoursMissingTitle')}
          action={
            canClinic ? (
              <Button variant="secondary" size="sm" onPress={toClinic}>
                {t('stf.clinicInfo')}
              </Button>
            ) : undefined
          }
        >
          {t('art.hoursMissing')}
        </Banner>
      ) : null}
      {data ? (
        <ListGroup header={t('sc.contact')}>
          <ListRow icon="phone" title={t('sc.phone')} value={data.clinic.phone ?? t('sc.notSet')} chevron={canClinic} onPress={toClinic} />
          <ListRow icon="clock" title={t('sc.hours')} value={hoursLabel(data.settings.clinicHours) ?? t('sc.notSet')} chevron={canClinic} onPress={toClinic} />
          <ListRow icon="chat-circle-text" title={t('sc.reply')} value={data.clinic.supportReplyTime ?? t('sc.notSet')} chevron={canClinic} onPress={toClinic} />
        </ListGroup>
      ) : null}
      <EntityList plural="articles" basePath="/staff/support-content" publishPermission="content.publish" searchPlaceholder={t('art.search')} />
    </StaffScreen>
  );
}

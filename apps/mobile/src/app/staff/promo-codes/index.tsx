import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Button, Dialog, TextField } from '../../../components';
import { t } from '../../../i18n';
import { PROMO_FILTERS } from '../../../staff/filters';
import { EntityList } from '../../../staff/EntityList';
import { StaffScreen } from '../../../staff/StaffScreen';
import { startNewDraft } from '../../../staff/useEntityEditor';

/** `/staff/promo-codes` — STF-19. The code is the ID: chosen once, never renamed; a taken code shows on first save. */
export default function PromoCodes() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [code, setCode] = useState('');
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  function start() {
    if (clean.length < 3) return;
    startNewDraft('promo-codes', { code: clean, description: clean, discount: { type: 'percent', value: 10 }, appliesTo: 'all:any', appliesLabel: t('promo.anything'), campaignId: null, startsAt: null, endsAt: null, totalLimit: null, perPerson: 1 });
    setAsking(false);
    setCode('');
    router.push('/staff/promo-codes/new' as Href);
  }
  return (
    <StaffScreen
      title={t('stf.promoCodes')}
      tabletFooter
      footer={
        <Button icon="plus" fullWidth onPress={() => setAsking(true)}>
          {t('promo.new')}
        </Button>
      }
    >
      <EntityList plural="promo-codes" filters={PROMO_FILTERS} publishPermission="selling.publish" searchPlaceholder={t('promo.search')} />
      <Dialog visible={asking} title={t('promo.new')} confirmLabel={t('promo.new')} cancelLabel={t('common.cancel')} onConfirm={start} onCancel={() => setAsking(false)}>
        <TextField label={t('promo.code')} helper={t('promo.codeHelp')} value={clean} onChangeText={setCode} autoCapitalize="characters" maxLength={20} />
      </Dialog>
    </StaffScreen>
  );
}

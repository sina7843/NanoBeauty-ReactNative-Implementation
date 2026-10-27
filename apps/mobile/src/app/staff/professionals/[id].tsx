import { staffServiceRowSchema, type ProfessionalDraft } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { Banner, Chip, FormSection, FullRow, SimpleTextEditor, Switch, TextField } from '../../../components';
import { t } from '../../../i18n';
import { useStaffQuery } from '../../../staff/api';
import { fieldGap } from '../../../staff/EditorChrome';
import { EntityEditScreen } from '../../../staff/EntityEditScreen';
import { PhotoField } from '../../../staff/PhotoField';
import { useTwoColumns } from '../../../staff/StaffScreen';
import { useEntityEditor } from '../../../staff/useEntityEditor';

/**
 * `/staff/professionals/[id]` — STF-22 / TAB-04: Profile, Photo (+ consent), Services performed, Visibility. A photo
 * or bio can't go live without the signed consent (C5).
 */
export default function ProfessionalEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<ProfessionalDraft>('professionals', id);
  const services = useStaffQuery(['services', 'all', ''], '/v1/staff/services?filter=all', z.array(staffServiceRowSchema));
  const f = editor.form;
  const ro = editor.readOnly || editor.service?.state === 'archived';
  const twoCol = useTwoColumns();
  const photoBlock = f ? (
    <>
      <PhotoField label={t('pro.photo')} value={f.photo} onChange={(photo) => editor.setForm({ photo })} disabled={ro} ratio={4 / 3} error={fieldGap(editor, 'photo', t('photo.altText'))} />
      <Switch label={t('pro.consent')} detail={t('pro.consentSub')} value={f.consent} disabled={ro} onValueChange={(v) => editor.setForm({ consent: v })} />
    </>
  ) : null;
  const performed = f?.services ?? [];
  const toggle = (sid: string) => editor.setForm({ services: performed.includes(sid) ? performed.filter((x) => x !== sid) : [...performed, sid] });
  const names = (services.data ?? []).filter((x) => performed.includes(x.id)).map((x) => x.name);
  return (
    <EntityEditScreen
      editor={editor}
      title={t('pro.edit')}
      back={{ to: '/staff/professionals', label: t('stf.professionals') }}
      name={f?.name ?? ''}
      publishPermission="professionals.publish"
      customerPreview={id && id !== 'new' ? (`/professionals/${id}` as const) : undefined}
      liveNote={{ title: t('pro.liveTitle'), body: t('pro.liveBody') }}
      // R4-SEL-13: TAB-04 puts the photo and consent in the aside; STF-22 phones show them after Profile.
      preview={twoCol && photoBlock ? photoBlock : null}
    >
      {f ? (
        <>
          {(f.photo || f.bio) && !f.consent ? (
            <Banner tone="warning" title={t('pro.consentMissing')}>
              {t('pro.consentBody', { name: f.name || t('pro.thisPerson') })}
            </Banner>
          ) : null}
          {/* TAB-04: Name | Title, then the Short bio editor full width (R4-DS-3/4); STF-22 phones keep a TextField. */}
          <FormSection title={t('pro.profile')} columns={twoCol ? 2 : 1}>
            <TextField label={t('ent.name')} value={f.name} onChangeText={(v) => editor.setForm({ name: v })} maxLength={60} disabled={ro} />
            <TextField label={t('pro.title')} value={f.title ?? ''} onChangeText={(v) => editor.setForm({ title: v || null })} maxLength={80} disabled={ro} optional />
            <FullRow>
              {twoCol ? (
                <SimpleTextEditor label={t('pro.bio')} value={f.bio ?? ''} onChangeText={(v) => editor.setForm({ bio: v || null })} max={300} rows={3} disabled={ro} />
              ) : (
                <TextField label={t('pro.bio')} value={f.bio ?? ''} onChangeText={(v) => editor.setForm({ bio: v || null })} multiline maxLength={300} disabled={ro} optional />
              )}
            </FullRow>
          </FormSection>
          {!twoCol ? photoBlock : null}
          <FormSection title={t('pro.services')} summary={names.join(', ') || t('pro.noServices')}>
            <View style={styles.chips}>
              {(services.data ?? [])
                .filter((x) => x.state !== 'archived')
                .map((x) => (
                  <Chip key={x.id} selected={performed.includes(x.id)} icon={performed.includes(x.id) ? 'check' : 'plus'} disabled={ro} onPress={() => toggle(x.id)}>
                    {x.name}
                  </Chip>
                ))}
            </View>
          </FormSection>
          <FormSection title={t('pro.visibility')}>
            <Switch label={t('pro.show')} detail={t('pro.showSub')} value={f.visible} disabled={ro} onValueChange={(v) => editor.setForm({ visible: v })} />
          </FormSection>
        </>
      ) : null}
    </EntityEditScreen>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] } });

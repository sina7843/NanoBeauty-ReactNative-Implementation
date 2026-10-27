import type { PolicyDraft } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, Card, SimpleTextEditor, TextField } from '../../../components';
import { t } from '../../../i18n';
import { clinicDateLong } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { EntityEditScreen, PreviewCard } from '../../../staff/EntityEditScreen';
import { AuditEntry } from '../../../staff/Governance';
import { useEntityEditor } from '../../../staff/useEntityEditor';

/**
 * `/staff/policies/[id]` — STF-33 editor. Policy wording is high-risk (D35); the change note goes into the version
 * history, shown as audit lines ("Naz published Refund v2 · 12 Sep 2026", NG-ST-24 f). Sample wording is flagged.
 */
export default function PolicyEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<PolicyDraft>('policies', id);
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const f = editor.form;
  const ro = editor.readOnly;
  const history = editor.service?.history ?? [];
  const setSection = (i: number, patch: Partial<PolicyDraft['sections'][number]>) => f && editor.setForm({ sections: f.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  return (
    <EntityEditScreen
      editor={editor}
      title={t('stf.policies')}
      back={{ to: '/staff/policies', label: t('stf.policies') }}
      name={f?.title ?? ''}
      publishPermission="policies.publish"
      // STF-33: Save / Publish wait while any section is over the editor's 1200 (NG-DS-18).
      blocked={!!f?.sections.some((x) => x.body.length > 1200)}
      customerPreview={id ? (`/legal/${id}` as Href) : undefined}
      preview={
        f ? (
          <>
            <PreviewCard title={f.title} lines={f.sections.map((s) => s.heading)} />
            {history.length ? (
              <Card>
                {history.map((h, i) => (
                  <AuditEntry key={`${h.at}-${i}`} actor={h.actor} item={`policy:${id}`} itemName={h.action} reason={h.note} time={clinicDateLong(h.at, tz)} last={i === history.length - 1} />
                ))}
              </Card>
            ) : null}
          </>
        ) : null
      }
    >
      {f ? (
        <>
          {editor.service?.sample ? (
            <Banner tone="warning" title={t('pol.sampleTitle')}>
              {t('pol.sampleBody')}
            </Banner>
          ) : null}
          <TextField label={t('ent.name')} value={f.title} onChangeText={(v) => editor.setForm({ title: v })} maxLength={80} disabled={ro} />
          {f.sections.map((s, i) => (
            <Card key={i}>
              <TextField label={t('pol.heading')} value={s.heading} onChangeText={(v) => setSection(i, { heading: v })} maxLength={120} disabled={ro} />
              <SimpleTextEditor
                label={f.sections.length === 1 ? t('pol.editorLabel', { title: f.title, version: (editor.service?.version ?? 0) + 1 }) : s.heading || t('pol.body')}
                value={s.body}
                onChangeText={(v) => setSection(i, { body: v })}
                max={1200}
                rows={7}
                disabled={ro}
              />
              {f.sections.length > 1 ? (
                <View style={styles.right}>
                  <Button variant="tertiary" size="sm" disabled={ro} onPress={() => editor.setForm({ sections: f.sections.filter((_, j) => j !== i) })}>
                    {t('pol.removeSection')}
                  </Button>
                </View>
              ) : null}
            </Card>
          ))}
          <Button variant="tertiary" icon="plus" disabled={ro || f.sections.length >= 30} onPress={() => editor.setForm({ sections: [...f.sections, { heading: '', body: '' }] })}>
            {t('pol.addSection')}
          </Button>
          <TextField label={t('pol.changeNote')} value={f.changeNote ?? ''} onChangeText={(v) => editor.setForm({ changeNote: v })} maxLength={200} disabled={ro} />
        </>
      ) : null}
    </EntityEditScreen>
  );
}

const styles = StyleSheet.create({ right: { alignItems: 'flex-end', marginTop: space['2'] } });

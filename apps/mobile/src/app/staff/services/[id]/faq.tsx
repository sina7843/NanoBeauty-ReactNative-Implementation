import { staffSummarySchema } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { setPreviewDraft } from '../../../../staff/previewDraft';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, FAQBlock, FormSection, IconButton, ListGroup, ListRow, moveItem, ReorderList, Badge, SimpleTextEditor, Skeleton, TextField } from '../../../../components';
import { t } from '../../../../i18n';
import { useStaffQuery } from '../../../../staff/api';
import { EditorActions, EditorBanners } from '../../../../staff/EditorChrome';
import { EditorHeader } from '../../../../staff/EntityEditScreen';
import { StaffScreen, useTwoColumns } from '../../../../staff/StaffScreen';
import { useServiceEditor } from '../../../../staff/useServiceEditor';

/**
 * `/staff/services/[id]/faq` — STF-40 (ready, live): the FAQBlock preview of every answer, the questions in order
 * (ReorderList), and one question open for editing (N-SEL-19). Edits make a new draft; clients keep the live answers.
 */
export default function FaqEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useServiceEditor(id);
  const twoCol = useTwoColumns();
  const summary = useStaffQuery(['summary'], '/v1/staff/summary', staffSummarySchema);
  const [editing, setEditing] = useState(0);
  const f = editor.form;
  const s = editor.service;
  const ro = editor.readOnly || s?.state === 'archived';
  const back = { to: `/staff/services/${id}` as Href, label: f?.name ?? t('svc.edit') };
  if (!f || !s) {
    return (
      <StaffScreen title={t('svc.faq')} back={back}>
        {editor.query.isError ? (
          <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => editor.query.refetch()}>{t('error.retry')}</Button>}>
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={5} media={false} />
        )}
      </StaffScreen>
    );
  }
  const at = Math.min(editing, Math.max(f.faq.length - 1, 0));
  const item = f.faq[at];
  const setItem = (patch: Partial<{ q: string; a: string }>) => editor.setForm({ faq: f.faq.map((x, j) => (j === at ? { ...x, ...patch } : x)) });
  const actions = { editor, name: f.name, secondApprover: !!summary.data?.secondApprover };
  const filled = f.faq.filter((x) => x.q.trim() && x.a.trim());
  return (
    <StaffScreen
      title={t('svc.faq')}
      back={back}
      // R4-STF-3: the eye previews the treatment with the FAQ being edited.
      headerRight={
        <EditorHeader
          state={s.state}
          updatedAt={s.updatedAt}
          preview={() => {
            setPreviewDraft(`services:${s.id}`, f);
            router.push(`/staff/services/${s.id}/preview` as Href);
          }}
        />
      }
      footer={<EditorActions {...actions} part="buttons" buttons="row" />}
      // N-SEL-19: on phones the FAQ preview comes first (STF-40 board); tablets keep it in the aside.
      aside={twoCol && filled.length ? <FAQBlock title={t('faq.shownOn', { name: f.name })} items={filled} /> : null}
    >
      {!twoCol && filled.length ? <FAQBlock title={t('faq.shownOn', { name: f.name })} items={filled} /> : null}
      {s.sample ? (
        <View style={styles.start}>
          <Badge tone="sample">{t('faq.sample')}</Badge>
        </View>
      ) : null}
      {s.live && s.live.faq.length && !s.missing.length ? (
        <Banner tone="info" title={t('faq.liveTitle')}>
          {t('faq.liveNote')}
        </Banner>
      ) : null}
      <EditorBanners editor={editor} />
      {twoCol ? null : <EditorActions {...actions} part="notices" />}
      {/* STF-40 order (NG-DS-18 ReorderList): drag or Move up / Move down; customers see this order. */}
      {f.faq.length > 1 ? (
        <ReorderList
          items={f.faq.map((x, i) => ({ key: String(i), title: x.q.trim() || `${t('faq.question')} ${i + 1}` }))}
          disabled={ro}
          onMove={(from, to) => {
            editor.setForm({ faq: moveItem(f.faq, from, to) });
            if (from === at) setEditing(to);
          }}
        />
      ) : null}
      {f.faq.length ? (
        <ListGroup>
          {f.faq.map((x, i) => (
            <ListRow key={i} title={x.q.trim() || `${t('faq.question')} ${i + 1}`} value={i === at ? t('faq.editingShort') : undefined} chevron={i !== at} onPress={() => setEditing(i)} />
          ))}
        </ListGroup>
      ) : null}
      {item ? (
        <FormSection title={t('faq.editing', { n: at + 1 })}>
          <TextField label={t('faq.question')} value={item.q} onChangeText={(v) => setItem({ q: v })} maxLength={200} disabled={ro} />
          <SimpleTextEditor label={t('faq.answer')} value={item.a} onChangeText={(v) => setItem({ a: v })} max={400} disabled={ro} />
          {!ro ? (
            <View style={styles.end}>
              <IconButton
                icon="trash"
                label={t('faq.remove', { n: at + 1 })}
                onPress={() => {
                  editor.setForm({ faq: f.faq.filter((_, j) => j !== at) });
                  setEditing(Math.max(0, at - 1));
                }}
              />
            </View>
          ) : null}
        </FormSection>
      ) : null}
      <View style={styles.start}>
        <Button
          variant="tertiary"
          icon="plus"
          disabled={ro || f.faq.length >= 30}
          onPress={() => {
            editor.setForm({ faq: [...f.faq, { q: '', a: '' }] });
            setEditing(f.faq.length);
          }}
        >
          {t('faq.add')}
        </Button>
      </View>
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  start: { alignItems: 'flex-start' },
  end: { alignItems: 'flex-end', marginTop: space['2'] },
});

import type { ArticleDraft } from '@nano/contracts';
import { useLocalSearchParams, type Href } from 'expo-router';
import { Switch, TextField } from '../../../components';
import { t } from '../../../i18n';
import { ListTextField, splitParagraphs } from '../../../staff/ListTextField';
import { EntityEditScreen, PreviewCard } from '../../../staff/EntityEditScreen';
import { useEntityEditor } from '../../../staff/useEntityEditor';

/** `/staff/support-content/[id]` — STF-10 question editor; customers see it on SUP-02 once published. */
export default function ArticleEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<ArticleDraft>('articles', id);
  const f = editor.form;
  const ro = editor.readOnly || editor.service?.state === 'archived';
  return (
    <EntityEditScreen
      editor={editor}
      title={t('art.edit')}
      back={{ to: '/staff/support-content', label: t('stf.supportContent') }}
      name={f?.title ?? ''}
      publishPermission="content.publish"
      customerPreview={id && id !== 'new' ? (`/support/${id}` as Href) : undefined}
      preview={f ? <PreviewCard title={f.title} lines={f.body} /> : null}
    >
      {f ? (
        <>
          <TextField label={t('art.question')} value={f.title} onChangeText={(v) => editor.setForm({ title: v })} maxLength={120} disabled={ro} />
          <ListTextField
            key={`b${editor.service?.version}`}
            label={t('art.answer')}
            helper={t('art.answerHelp')}
            items={f.body}
            onItems={(body) => editor.setForm({ body })}
            split={splitParagraphs}
            join={(i) => i.join('\n\n')}
            multiline
            disabled={ro}
          />
          <Switch label={t('art.onHub')} detail={t('art.onHubSub')} value={f.onHub} disabled={ro} onValueChange={(v) => editor.setForm({ onHub: v })} />
        </>
      ) : null}
    </EntityEditScreen>
  );
}

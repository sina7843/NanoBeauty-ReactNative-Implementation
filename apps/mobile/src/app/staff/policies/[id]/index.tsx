import type { PolicyDraft } from '@nano/contracts';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Banner, ListRow, SimpleTextEditor, Text, TextField } from '../../../../components';
import { t } from '../../../../i18n';
import { EntityEditScreen } from '../../../../staff/EntityEditScreen';
import { useEntityEditor } from '../../../../staff/useEntityEditor';

type Section = PolicyDraft['sections'][number];
const MAX = 1200;

/**
 * STF-33 keeps policies as heading + text sections (ACC-11 shows the headings); the board edits them as one text
 * (R5-STF-14). A line "# Heading" starts a section; text before the first heading is a section without one. Every
 * heading and every word round-trips; only an empty-headed section after the first joins the one before it.
 */
export const sectionsToText = (sections: Section[]) => sections.map((s) => (s.heading ? `# ${s.heading}\n${s.body}` : s.body)).join('\n\n');
export function textToSections(text: string): Section[] {
  const out: Section[] = [{ heading: '', body: '' }];
  for (const line of text.split('\n')) {
    const h = /^# (.*)$/.exec(line);
    if (h) out.push({ heading: h[1]!.trim(), body: '' });
    else out[out.length - 1]!.body += `${line}\n`;
  }
  const sections = out.map((s) => ({ heading: s.heading, body: s.body.trim() })).filter((s) => s.heading || s.body);
  return sections.length ? sections : [{ heading: '', body: '' }];
}

/**
 * `/staff/policies/[id]` — STF-33 view=editor: PublishState + eye, the Sample text warning, one SimpleTextEditor
 * "{Policy} (v3 draft)", "What changed (for the history)", Save draft / Publish (Submit). The history is its own
 * screen (view=history, `/staff/policies/[id]/history`). Policy wording is high-risk (D35).
 */
export default function PolicyEdit() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const editor = useEntityEditor<PolicyDraft>('policies', id);
  const f = editor.form;
  const ro = editor.readOnly;
  const history = editor.service?.history ?? [];
  // The typed text; it follows the form only when the sections change from outside (Load the latest, a saved draft).
  const [text, setText] = useState<string | null>(null);
  const shown = text !== null && f && JSON.stringify(textToSections(text)) === JSON.stringify(f.sections) ? text : f ? sectionsToText(f.sections) : '';
  return (
    <EntityEditScreen
      editor={editor}
      title={t('stf.policies')}
      back={{ to: '/staff/policies', label: t('stf.policies') }}
      name={f?.title ?? ''}
      publishPermission="policies.publish"
      // STF-33: Save / Publish wait while the text is over the editor's 1200 (NG-DS-18).
      blocked={shown.length > MAX}
      customerPreview={id ? (`/legal/${id}` as Href) : undefined}
      extraActions={history.length ? <ListRow icon="clock-counter-clockwise" title={t('pol.history')} onPress={() => router.push(`/staff/policies/${id}/history` as Href)} /> : null}
    >
      {f ? (
        <>
          {editor.service?.sample ? (
            <Banner tone="warning" title={t('pol.sampleTitle')}>
              {t('pol.sampleBody')}
            </Banner>
          ) : null}
          {/* The next version is one more than the published ones (the server numbers it the same way on publish). */}
          <SimpleTextEditor
            label={t('pol.editorLabel', { title: f.title, version: history.length + 1 })}
            value={shown}
            onChangeText={(v) => {
              setText(v);
              editor.setForm({ sections: textToSections(v) });
            }}
            max={MAX}
            rows={7}
            disabled={ro}
          />
          {f.sections.some((s) => s.heading) ? (
            <Text variant="caption" tone="inkMuted">
              {t('pol.headingHelp')}
            </Text>
          ) : null}
          <TextField label={t('pol.changeNote')} value={f.changeNote ?? ''} onChangeText={(v) => editor.setForm({ changeNote: v })} maxLength={200} disabled={ro} />
        </>
      ) : null}
    </EntityEditScreen>
  );
}

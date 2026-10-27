import { staffSummarySchema, type Permission } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Banner, Button, Card, IconButton, ListGroup, ListRow, Skeleton, Text } from '../components';
import { t, type StringKey } from '../i18n';
import { savedWhen } from '../i18n/format';
import { useSettings } from '../settings/useSettings';
import { useStaffQuery } from './api';
import { EditorActions, EditorBanners } from './EditorChrome';
import { PublishState } from './Governance';
import { StaffScreen, useTwoColumns } from './StaffScreen';
import type { useEntityEditor } from './useEntityEditor';

type Editor = ReturnType<typeof useEntityEditor>;

/**
 * The header row right of "‹ Back" (N-SEL-2, NG-ST-8, NG-ST-other j/m): PublishState with the lifecycle phase, the
 * relative "Saved 2 min ago" in the clinic's zone, and the outline eye "Preview as a customer".
 */
/** The eye opens a customer screen, or (R4-STF-3) a callback that hands the unsaved draft to its preview first. */
type Preview = Href | (() => void);

export function EditorHeader({ state, phase, updatedAt, detail, preview }: { state: Parameters<typeof PublishState>[0]['state']; phase?: string | null; updatedAt?: string | null; detail?: string; preview?: Preview }) {
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  // The relative stamp is computed once per render from the server time; it doesn't tick.
  const [now] = useState(() => Date.now());
  const saved = detail ?? (updatedAt ? t('svc.savedAgo', { time: savedWhen(updatedAt, tz, now) }) : undefined);
  return (
    <>
      <PublishState state={state} phase={phase} />
      {saved ? (
        <Text variant="caption" tone="inkMuted">
          {saved}
        </Text>
      ) : null}
      {/* TAB-01..04 / STF-03: the outline eye at the default size (48) at the end of the row (N-DS-5). */}
      {preview ? <View style={styles.spacer} /> : null}
      {preview ? <IconButton icon="eye" variant="outline" label={t('svc.preview')} onPress={() => (typeof preview === 'function' ? preview() : router.push(preview))} /> : null}
    </>
  );
}

/** TAB-01..04 aside card 1 header row: PublishState, saved time, then the eye at the end (N-DS-5). */
export const asideHeadStyle = { flexDirection: 'row', alignItems: 'center', gap: space['2'], flexWrap: 'wrap', marginBottom: space['3'] } as const;

/**
 * STF-06/16/20/22/33 frame: state header, shared banners, form, and the preview + actions column (TAB-01 on
 * tablets). Phones: Save draft | Publish is the fixed bottom bar (NG-ST-21); tablets: a card in the aside (N-DS-5).
 */
export function EntityEditScreen({
  editor,
  title,
  back,
  name,
  publishPermission,
  preview,
  customerPreview,
  extraActions,
  missingTitle,
  missingBody,
  liveNote,
  blocked,
  draftDetail,
  children,
}: {
  editor: Editor;
  title: string;
  back: { to: Href; label: string };
  name: string;
  publishPermission: Permission;
  preview?: ReactNode;
  /** The customer screen the eye button opens (WAL-07, OFR-03, TRT-06, SUP-01, ACC-11…). */
  customerPreview?: Preview;
  extraActions?: ReactNode;
  missingTitle?: StringKey;
  missingBody?: 'count';
  liveNote?: { title: string; body: string };
  /** A field shows its own error: Save draft / Publish / Submit wait until it's fixed (NG-ST-3, NG-ST-17). */
  blocked?: boolean;
  /** STF-20: a never-published draft's header reads "Not live" instead of the saved time. */
  draftDetail?: string;
  children: ReactNode;
}) {
  const summary = useStaffQuery(['summary'], '/v1/staff/summary', staffSummarySchema);
  const twoCol = useTwoColumns();
  const s = editor.service;
  if (!editor.form || !s) {
    return (
      <StaffScreen title={title} back={back}>
        {editor.query.isError ? (
          <Banner
            tone="danger"
            title={t('error.title')}
            action={
              <Button variant="secondary" size="sm" onPress={() => editor.query.refetch()}>
                {t('error.retry')}
              </Button>
            }
          >
            {t('error.body')}
          </Banner>
        ) : (
          <Skeleton lines={6} media={false} />
        )}
      </StaffScreen>
    );
  }
  const actions = { editor, name, secondApprover: !!summary.data?.secondApprover, publishPermission, blocked };
  const header = <EditorHeader state={s.state} phase={s.phase} updatedAt={s.updatedAt} detail={s.state === 'draft' && !s.live ? draftDetail : undefined} preview={s.id === 'new' ? undefined : customerPreview} />;
  return (
    <StaffScreen
      title={title}
      back={back}
      // TAB-01: on tablets the state, saved time and eye open the aside's first card, above the preview (N-DS-5).
      headerRight={twoCol ? undefined : header}
      footer={<EditorActions {...actions} part="buttons" buttons="row" />}
      aside={
        <>
          {twoCol ? (
            <Card>
              <View style={asideHeadStyle}>{header}</View>
              {preview}
            </Card>
          ) : (
            preview
          )}
          {twoCol ? <EditorActions {...actions} part="notices" /> : null}
          {extraActions ? <Card>{extraActions}</Card> : null}
          {s.facts.length ? (
            <ListGroup header={t('stf.facts')}>
              {s.facts.map((f) => (
                <ListRow key={f.label} title={f.label} subtitle={f.value || undefined} chevron={false} />
              ))}
            </ListGroup>
          ) : null}
        </>
      }
    >
      <EditorBanners editor={editor} missingTitle={missingTitle} missingBody={missingBody} liveNote={liveNote} />
      {twoCol ? null : <EditorActions {...actions} part="notices" />}
      {children}
    </StaffScreen>
  );
}

/** Simple preview card used by editors without a customer component. */
export function PreviewCard({ overline, title, lines }: { overline?: string; title: string; lines: (string | null | undefined)[] }) {
  return (
    <Card>
      <Text variant="overline" tone="inkMuted">
        {overline ?? t('svc.preview')}
      </Text>
      <Text variant="titleLg">{title}</Text>
      {lines.filter(Boolean).map((l, i) => (
        <Text key={i} variant="caption" tone="inkMuted" numberOfLines={4}>
          {l}
        </Text>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  spacer: { flex: 1 },
});

export const editorStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space['3'], flexWrap: 'wrap' },
  cell: { flex: 1, minWidth: 140 },
});

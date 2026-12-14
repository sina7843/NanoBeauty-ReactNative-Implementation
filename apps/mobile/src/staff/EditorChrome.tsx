import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { Banner, Button, Dialog, EditConflict, useToast } from '../components';
import { t, type StringKey } from '../i18n';
import { savedWhen } from '../i18n/format';
import { useSettings } from '../settings/useSettings';
import type { ConflictInfo } from './api';
import { humanize, readableValue } from './readable';
import { PublishConfirmBody } from './Governance';
import type { Permission } from '@nano/contracts';

/** What the shared chrome needs from an editor: services (useServiceEditor) and NANO-08 items (useEntityEditor). */
type Editor = {
  service: { missing: string[]; missingFields?: string[]; highRiskChanges: string[]; changeLines?: string[]; state: string } | null;
  problem: 'conflict' | 'offline' | 'failed' | 'invalid' | 'refused' | null;
  /** The server's own sentence for a refusal (completeness, self-action, business rule). */
  message?: string | null;
  /** Who saved the newer version and when (409), for EditConflict. */
  conflict?: ConflictInfo;
  /** The unsaved edits, so "Copy my edits" can put them on the clipboard before reviewing theirs. */
  form?: Record<string, unknown> | null;
  readOnly: boolean;
  restored: boolean;
  busy: string | null;
  dirty: boolean;
  loadLatest: () => unknown;
  /** The saved item (with its fresh `missing` list), or null when the save failed. */
  save: () => Promise<unknown>;
  submit: () => Promise<unknown>;
  publish: () => Promise<'published' | 'waiting' | null>;
};

/** "Add a duration and add alt text … before you publish." from the server's blocker lines (STF-03 invalid). */
export function missingSentence(lines: string[]): string {
  const parts = lines.map((l, i) => (i === 0 ? l : l.charAt(0).toLowerCase() + l.slice(1)));
  return t('stf.missingBody', { list: parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? '') });
}

/** The error a form field shows when the server's blocker list names it (N-STF-6). */
export function fieldGap(editor: Pick<Editor, 'service'>, field: string, text: string = t('stf.required')): string | undefined {
  return editor.service?.missingFields?.includes(field) ? text : undefined;
}

/**
 * STF-03 shared states on every staff edit screen: conflict, offline (read only), savefailed, restored edits, the
 * danger "N things missing" banner (title per kind, N-STF-6 / N-SEL-1) and the "This is live" note (N-SEL-1).
 */
export function EditorBanners({
  editor,
  missingTitle = 'svc.missingTitle',
  missingBody,
  liveNote,
}: {
  editor: Editor;
  missingTitle?: StringKey;
  /** STF-16: "Fix {count} fields before you publish." plus the list, instead of one sentence. */
  missingBody?: 'count';
  liveNote?: { title: string; body: string };
}) {
  const s = editor.service;
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const toast = useToast();
  const form = editor.form;
  // "Copy my edits" (DS EditConflict): the edits go straight to the clipboard as readable lines; the toast confirms.
  const copy = form
    ? async () => {
        const text = Object.entries(form)
          .map(([k, v]) => `${humanize(k)}: ${readableValue(v)}`)
          .join('\n');
        if (await Clipboard.setStringAsync(text).catch(() => false)) toast({ tone: 'success', message: t('kit.conflict.copied') });
      }
    : undefined;
  return (
    <>
      {editor.problem === 'conflict' ? (
        <EditConflict
          who={editor.conflict?.by}
          when={editor.conflict?.at ? savedWhen(editor.conflict.at, tz) : undefined}
          onReview={editor.loadLatest}
          onCopy={copy}
        />
      ) : null}
      {editor.problem === 'offline' ? (
        <Banner tone="offline" title={t('stf.offline')}>
          {t('stf.offlineBody')}
        </Banner>
      ) : null}
      {editor.problem === 'refused' ? (
        <Banner tone="danger" title={t('stf.refused')}>
          {editor.message ?? t('error.body')}
        </Banner>
      ) : null}
      {editor.problem === 'failed' || editor.problem === 'invalid' || editor.restored ? (
        <Banner tone="danger" title={t('stf.saveFailed')}>
          {editor.problem === 'invalid' && editor.message ? editor.message : t('stf.saveFailedBody')}
        </Banner>
      ) : null}
      {liveNote && s && (s.state === 'live' || s.state === 'unavailable') && !s.missing.length ? (
        <Banner tone="info" title={liveNote.title}>
          {liveNote.body}
        </Banner>
      ) : null}
      {s && s.missing.length ? (
        <Banner tone="danger" title={t(missingTitle, { count: s.missing.length })}>
          {missingBody === 'count' ? [t('stf.fixFields', { count: s.missing.length }), ...s.missing.map((m) => `• ${m}`)].join('\n') : missingSentence(s.missing)}
        </Banner>
      ) : null}
    </>
  );
}

/**
 * Save draft, then Publish (Owner, after a confirm step — STF-09 self-publish) or Submit (Editor). An Editor never
 * sees Publish (D35); the server enforces the same.
 */
export function EditorActions({
  editor,
  name,
  secondApprover,
  publishPermission = 'content.publish',
  blocked = false,
  part = 'all',
  buttons = 'stack',
}: {
  editor: Editor;
  name: string;
  secondApprover: boolean;
  publishPermission?: Permission;
  /** A field shows an error (mistyped date, price above regular): nothing can be saved until it's fixed (NG-ST-3). */
  blocked?: boolean;
  /** `notices`: only the high-risk banners (above the form); `buttons`: only the buttons (footer / aside card). */
  part?: 'all' | 'notices' | 'buttons';
  /** `row`: Save draft | Publish side by side (phone footer, tablet aside card, NG-ST-21 / N-DS-5). */
  buttons?: 'stack' | 'row';
}) {
  const { me } = useAuth();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const canPublish = !!me?.permissions.includes(publishPermission);
  const off = editor.readOnly || editor.problem === 'conflict' || !editor.service || editor.service.state === 'archived' || blocked;
  // The server's blocker list is from the last save; once the person edits, Publish / Submit open again and the
  // server re-checks after saving (NG-ST-6).
  const stale = !editor.dirty && !!editor.service?.missing.length;
  const stillMissing = (saved: unknown) => !saved || !!(saved as { missing?: string[] }).missing?.length;
  const s = editor.service;
  const risky = s?.highRiskChanges ?? [];
  const price = risky.includes('price') && publishPermission === 'content.publish';
  const other = price ? [] : (risky.filter((r) => r === 'price' || r === 'offerTerms' || r === 'policy') as ('price' | 'offerTerms' | 'policy')[]);
  const notices = (
    <>
      {price ? (
        <Banner tone="info" title={canPublish ? t('svc.priceChange') : t('svc.priceChangeEditorTitle')}>
          {canPublish ? (secondApprover ? t('svc.priceChangeSecond') : t('svc.priceChangeOwner')) : t('svc.priceChangeEditor')}
        </Banner>
      ) : null}
      {other.length ? (
        <Banner tone="info" title={t('stf.highRisk')}>
          {[...other.map((r) => t(`stf.highRisk.${r}`)), canPublish ? (secondApprover ? t('stf.secondApprover') : null) : t('stf.editorSubmit')].filter(Boolean).join(' ')}
        </Banner>
      ) : null}
    </>
  );
  if (part === 'notices') return notices;
  const save = (
    <Button
      variant="secondary"
      fullWidth={buttons === 'row'}
      loading={editor.busy === 'save'}
      disabled={off || !editor.dirty}
      onPress={async () => {
        if (await editor.save()) toast({ tone: 'success', message: t('svc.saved') });
      }}
    >
      {t('svc.saveDraft')}
    </Button>
  );
  const go = canPublish ? (
    <Button
      fullWidth={buttons === 'row'}
      loading={editor.busy === 'publish'}
      disabled={off || stale}
      onPress={async () => {
        // Save the fresh edits first; the confirm opens only when nothing is missing any more.
        if (editor.dirty && stillMissing(await editor.save())) return;
        setConfirming(true);
      }}
    >
      {t('svc.publish')}
    </Button>
  ) : (
    <Button
      fullWidth={buttons === 'row'}
      loading={editor.busy === 'submit'}
      disabled={off || s?.state === 'review' || stale}
      onPress={async () => {
        if (await editor.submit()) toast({ tone: 'success', message: t('svc.submitted') });
      }}
    >
      {t('svc.submit')}
    </Button>
  );
  return (
    <>
      {part === 'all' ? notices : null}
      {buttons === 'row' ? (
        <View style={styles.row}>
          <View style={styles.flex}>{save}</View>
          <View style={styles.flex}>{go}</View>
        </View>
      ) : (
        <>
          {save}
          {go}
        </>
      )}
      <Dialog
        visible={confirming}
        title={t('svc.publishTitle', { name })}
        confirmLabel={t('svc.publish')}
        cancelLabel={t('common.cancel')}
        loading={editor.busy === 'publish'}
        onCancel={() => setConfirming(false)}
        onConfirm={async () => {
          const outcome = await editor.publish();
          setConfirming(false);
          if (outcome) toast({ tone: outcome === 'published' ? 'success' : 'info', message: outcome === 'published' ? t('svc.published') : t('svc.waiting') });
        }}
      >
        <PublishConfirmBody lines={editor.service?.changeLines ?? []} />
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexBasis: '100%' },
  flex: { flex: 1 },
});

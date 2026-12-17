import { staffResultSchema, type StaffResult } from '@nano/contracts';
import { radius, space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../../auth/AuthProvider';
import { Banner, EmptyState, ListGroup, PhotoFrame, Switch, Text, useToast } from '../../components';
import { imageFor } from '../../content/images';
import { t } from '../../i18n';
import { problemText, useStaffQuery } from '../../staff/api';
import { StaffLoad, StaffScreen } from '../../staff/StaffScreen';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * `/staff/results` — STF-48 (design v1.4, D-QA-64): a written-consent switch per before/after pair. On = both photos
 * active and the pair on RES-01, Home and TRT-05; off = both photos draft (404 to customers). Only the Owner changes
 * them (`content.publish`; the API refuses anyone else); an Editor sees the list with the info line.
 */
export default function StaffResults() {
  const { session, me } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const owner = !!me?.permissions.includes('content.publish');
  const list = useStaffQuery(['results'], '/v1/staff/results', z.array(staffResultSchema));
  const [busy, setBusy] = useState<string | null>(null);

  async function setConsent(r: StaffResult, consent: boolean) {
    setBusy(r.id);
    try {
      await session.authed(`/v1/staff/results/${encodeURIComponent(r.id)}/consent`, { method: 'PUT', body: { consent } });
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['staff', 'results'] }), queryClient.invalidateQueries({ queryKey: ['content', 'results'] })]);
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <StaffScreen title={t('stfres.title')}>
      <Banner tone="info">{owner ? t('stfres.ownerInfo') : t('stfres.editorInfo')}</Banner>
      {!list.data ? (
        <StaffLoad query={list} />
      ) : list.data.length ? (
        <ListGroup>
          {list.data.map((r) => (
            <Row key={r.id} result={r} disabled={!owner || busy === r.id} onChange={(v) => setConsent(r, v)} />
          ))}
        </ListGroup>
      ) : (
        <EmptyState icon="eye" title={t('stfres.empty')} />
      )}
    </StaffScreen>
  );
}

function Row({ result, disabled, onChange }: { result: StaffResult; disabled: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  // NF-77: "12D HIFU, jawline", not "12D HIFU · 12D HIFU, jawline".
  const name = result.caption.toLowerCase().startsWith(result.serviceName.toLowerCase()) ? result.caption : `${result.serviceName} · ${result.caption}`;
  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      <View style={styles.top}>
        <View style={styles.thumbs}>
          <View style={styles.thumb}>
            <PhotoFrame source={imageFor(result.before.photo)} alt={t('stfres.beforeAlt', { name })} ratio="1 / 1" rounded={false} />
          </View>
          <View style={styles.thumb}>
            <PhotoFrame source={imageFor(result.after.photo)} alt={t('stfres.afterAlt', { name })} ratio="1 / 1" rounded={false} />
          </View>
        </View>
        <View style={styles.flex}>
          <Text variant="body" strong>
            {name}
          </Text>
          <Text variant="caption" tone="inkMuted">
            {result.consentConfirmed ? t('stfres.shown') : t('stfres.hidden')}
          </Text>
        </View>
      </View>
      <Switch label={t('stfres.switch')} value={result.consentConfirmed} disabled={disabled} onValueChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space['0-5'] },
  row: { gap: space['1'], paddingTop: 10, paddingHorizontal: space['4'], borderBottomWidth: StyleSheet.hairlineWidth },
  top: { flexDirection: 'row', gap: space['3'], alignItems: 'center' },
  thumbs: { flexDirection: 'row', gap: 6 },
  thumb: { width: 56, height: 56, borderRadius: radius.sm, overflow: 'hidden' },
});

import { contentFlagSchema, type ContentFlag } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '../auth/AuthProvider';
import { Button, FormSection, Text, useToast } from '../components';
import { t } from '../i18n';
import { useIsOnline } from '../lib/network';
import { problemText, useStaffQuery } from './api';

/**
 * STF-32 clinic section (CONTENT-IMPORT §6): the open clinic questions the content import wrote (which hours, which
 * number takes texts), each with "Mark as checked". STF-01 "Clinic details · n" counts the same rows.
 */
export function ClinicFlags() {
  const { session, me } = useAuth();
  // Owner (clinic.manage): STF-32 itself is Owner-only, but a role with Rules and not Clinic must not 403 here.
  const allowed = !!me?.permissions.includes('clinic.manage');
  const online = useIsOnline();
  const toast = useToast();
  const queryClient = useQueryClient();
  const flags = useStaffQuery(['content-flags', 'clinic'], '/v1/staff/content-flags?entity=clinic', z.array(contentFlagSchema), allowed);
  const [busy, setBusy] = useState<string | null>(null);
  if (!allowed || !flags.data) return null;

  async function check(f: ContentFlag) {
    setBusy(f.id);
    try {
      await session.authed(`/v1/staff/content-flags/${f.id}/resolve`, { method: 'POST', body: {} });
      toast({ tone: 'success', message: t('rules.flagChecked') });
      await queryClient.invalidateQueries({ queryKey: ['staff', 'content-flags'] });
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <FormSection title={t('rules.flags')} summary={flags.data.length ? String(flags.data.length) : t('rules.flagsNone')} open={flags.data.length > 0}>
      <Text variant="caption" tone="inkMuted">
        {flags.data.length ? t('rules.flagsNote') : t('rules.flagsNone')}
      </Text>
      {flags.data.map((f) => (
        <View key={f.id} style={styles.flag}>
          <Text variant="body">{f.note}</Text>
          <Button variant="secondary" size="sm" icon="check" loading={busy === f.id} disabled={online === false} onPress={() => check(f)}>
            {t('rules.flagCheck')}
          </Button>
        </View>
      ))}
    </FormSection>
  );
}

const styles = StyleSheet.create({
  flag: { gap: space['2'], alignItems: 'flex-start' },
});

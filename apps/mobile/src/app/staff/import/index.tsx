import { importSchema, type ImportField, type ImportJob } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { Badge, Banner, Button, Chip, ListGroup, ListRow, Text } from '../../../components';
import { t } from '../../../i18n';
import { problemOf, problemText } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';

const FIELDS: ImportField[] = ['name', 'category', 'price', 'duration', 'description'];

/**
 * `/staff/import` — STF-41 (mapped, missing): CSV file → match columns. Nothing goes live here; every service is
 * reviewed next (STF-42). Manual entry stays available from Services.
 */
export default function ImportFile() {
  const router = useRouter();
  const { session } = useAuth();
  const [job, setJob] = useState<ImportJob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick() {
    setError(null);
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel'], copyToCacheDirectory: true });
    const file = res.canceled ? null : res.assets[0];
    if (!file) return;
    setBusy(true);
    try {
      const csv = await (await fetch(file.uri)).text();
      const created = await session.authed('/v1/staff/imports', { method: 'POST', body: { filename: file.name, csv } });
      setJob(importSchema.parse(created.body));
    } catch (e) {
      // The server's own sentence for a file it can't read (NG-ST-13).
      const p = problemOf(e);
      setError(p.message ?? (p.kind === 'invalid' ? t('imp.missingBody') : t('error.body')));
    } finally {
      setBusy(false);
    }
  }

  async function map(field: ImportField, column: string | null) {
    if (!job) return;
    try {
      const res = await session.authed(`/v1/staff/imports/${job.id}/mapping`, { method: 'PUT', body: { mapping: { ...job.mapping, [field]: column } } });
      setJob(importSchema.parse(res.body));
    } catch (e) {
      setError(problemText(e));
    }
  }

  return (
    <StaffScreen
      title={t('imp.title')}
      back={{ to: '/staff/services', label: t('stf.services') }}
      footer={
        job ? (
          <Button size="lg" fullWidth disabled={!!job.missingRequired.length} onPress={() => router.push({ pathname: '/staff/import/review', params: { id: job.id } })}>
            {t('imp.review', { count: job.rowCount })}
          </Button>
        ) : undefined
      }
    >
      <Text variant="titleMd" accessibilityRole="header">
        {t('imp.heading')}
      </Text>
      <ListGroup header={t('imp.file')}>
        <ListRow
          icon="file-arrow-up"
          title={job ? job.filename : t('imp.pick')}
          subtitle={job ? `${t('imp.rows', { count: job.rowCount })} · ${t('imp.justNow')}` : undefined}
          value={job ? t('imp.change') : undefined}
          onPress={busy ? undefined : pick}
        />
      </ListGroup>
      {busy ? <Banner tone="info" title={t('common.loading')} /> : null}
      {error ? <Banner tone="danger" title={t('error.title')}>{error}</Banner> : null}
      {job ? (
        <>
          <Text variant="headline">{t('imp.columns')}</Text>
          {FIELDS.map((f) => (
            <View key={f} style={styles.field}>
              <View style={styles.fieldHead}>
                <Text variant="label">{t(`imp.field.${f}`)}</Text>
                {job.mapping[f] ? (
                  <Badge tone="success" icon="check">
                    {job.mapping[f]!}
                  </Badge>
                ) : (
                  <Badge tone="danger">{t('imp.notMatched')}</Badge>
                )}
              </View>
              <View style={styles.chips}>
                {job.header.map((h) => (
                  <Chip key={h} selected={job.mapping[f] === h} onPress={() => map(f, h)}>
                    {h}
                  </Chip>
                ))}
                <Chip selected={!job.mapping[f]} onPress={() => map(f, null)}>
                  {t('imp.notMatched')}
                </Chip>
              </View>
            </View>
          ))}
          {job.missingRequired.map((f) => (
            <Banner key={f} tone="warning" title={t('imp.missingTitle', { field: t(`imp.field.${f}`) })}>
              {t('imp.missingBody')}
            </Banner>
          ))}
          {!job.mapping.duration ? (
            <Banner tone="warning" title={t('imp.durationTitle')}>
              {t('imp.durationMissing')}
            </Banner>
          ) : null}
          <Text variant="caption" tone="inkMuted">
            {t('imp.nothingLive')}
          </Text>
        </>
      ) : null}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({
  field: { gap: space['2'] },
  fieldHead: { flexDirection: 'row', alignItems: 'center', gap: space['2'], flexWrap: 'wrap' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});

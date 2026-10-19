import { entitySchema, type CampaignDraft } from '@nano/contracts';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Banner, Button, ListGroup, ListRow, OfferCard, SegmentedControl, Skeleton, Text } from '../../../../components';
import { t } from '../../../../i18n';
import { useSettings } from '../../../../settings/useSettings';
import { useStaffQuery } from '../../../../staff/api';
import { draftAsOffer, previewDraftOf } from '../../../../staff/previewDraft';
import { StaffScreen } from '../../../../staff/StaffScreen';
import { PreviewTheme, useTheme } from '../../../../theme/ThemeProvider';

type Mode = 'light' | 'dark' | 'large';
const MODES: Mode[] = ['light', 'dark', 'large'];
const LABEL = { light: 'cmp.previewLight', dark: 'cmp.previewDark', large: 'cmp.previewLarge' } as const;

/**
 * `/staff/campaigns/[id]/preview` — STF-07: the unsaved edits (NG-ST-22) in the customer OfferCard, "Preview as"
 * Light / Dark / Large text (N-STF-9). Nothing is published here.
 */
export default function CampaignPreview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const local = previewDraftOf(`campaigns:${id}`) as CampaignDraft | null;
  const item = useStaffQuery(['campaigns', 'item', id], `/v1/staff/campaigns/${encodeURIComponent(id ?? '')}`, entitySchema, !!id && !local && id !== 'new');
  const settings = useSettings();
  const { scheme } = useTheme();
  const tz = settings.data?.data.clinic.timezone ?? 'America/Vancouver';
  const d = local ?? (item.data?.draft as CampaignDraft | undefined);
  const [nowMs] = useState(() => Date.now());
  const [mode, setMode] = useState<Mode>(scheme);
  return (
    <StaffScreen title={t('cmp.preview')} back={{ to: `/staff/campaigns/${id}` as Href, label: t('cmp.edit') }}>
      <Banner tone="info" title={t('cmp.previewOnly')}>
        {t('cmp.previewNote')}
      </Banner>
      <SegmentedControl label={t('cmp.previewAs')} options={MODES.map((m) => t(LABEL[m]))} value={t(LABEL[mode])} onChange={(v) => setMode(MODES.find((m) => t(LABEL[m]) === v)!)} />
      {d ? (
        <PreviewTheme scheme={mode === 'large' ? scheme : mode} scale={mode === 'large' ? 1.3 : 1}>
          <PreviewSurface>
            <OfferCard offer={draftAsOffer(id ?? '', d, nowMs)} timeZone={tz} onOpen={() => undefined} onTerms={() => undefined} />
            {d.body ? <Text variant="body">{d.body}</Text> : null}
            {d.terms.length ? (
              <ListGroup header={t('offer.terms')}>
                {d.terms.map((term) => (
                  <ListRow key={term} title={term} chevron={false} />
                ))}
              </ListGroup>
            ) : null}
          </PreviewSurface>
        </PreviewTheme>
      ) : (
        <Skeleton lines={4} />
      )}
      <Button variant="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace(`/staff/campaigns/${id}` as Href))}>
        {t('cmp.backToEdit')}
      </Button>
    </StaffScreen>
  );
}

/** The customer background behind the preview, in the preview's own scheme. */
function PreviewSurface({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.bg, padding: 12, borderRadius: 16, gap: 12 }}>{children}</View>;
}

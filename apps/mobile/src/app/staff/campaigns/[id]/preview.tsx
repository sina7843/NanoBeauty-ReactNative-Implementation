import { entitySchema, type CampaignDraft } from '@nano/contracts';
import { useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { ListGroup, ListRow, OfferCard, RichText } from '../../../../components';
import { t } from '../../../../i18n';
import { useSettings } from '../../../../settings/useSettings';
import { useStaffQuery } from '../../../../staff/api';
import { PreviewFrame } from '../../../../staff/PreviewFrame';
import { draftAsOffer, previewDraftOf } from '../../../../staff/previewDraft';

/**
 * `/staff/campaigns/[id]/preview` — STF-07: the unsaved edits (NG-ST-22) in the customer OfferCard, "Preview as"
 * Light / Dark / Large text (N-STF-9). `view=page` (the header eye) shows the offer page as the draft would look
 * (OFR-01: card, body, terms); the default is the card alone, as on STF-07 (R4-STF-3, R4-STF-6).
 */
export default function CampaignPreview() {
  const { id, view } = useLocalSearchParams<{ id: string; view?: string }>();
  const local = previewDraftOf(`campaigns:${id}`) as CampaignDraft | null;
  const item = useStaffQuery(['campaigns', 'item', id], `/v1/staff/campaigns/${encodeURIComponent(id ?? '')}`, entitySchema, !!id && !local && id !== 'new');
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const d = local ?? (item.data?.draft as CampaignDraft | undefined);
  const [nowMs] = useState(() => Date.now());
  const page = view === 'page';
  return (
    <PreviewFrame bannerBody={t('cmp.previewNote')} back={`/staff/campaigns/${id}` as Href}>
      {d ? (
        <>
          <OfferCard offer={draftAsOffer(id ?? '', d, nowMs)} timeZone={tz} onOpen={() => undefined} onTerms={() => undefined} />
          {page && d.body ? <RichText variant="body">{d.body}</RichText> : null}
          {page && d.terms.length ? (
            <ListGroup header={t('offer.terms')}>
              {d.terms.map((term) => (
                <ListRow key={term} title={term} chevron={false} />
              ))}
            </ListGroup>
          ) : null}
        </>
      ) : null}
    </PreviewFrame>
  );
}

import { categoryRowSchema, staffServiceSchema, type ServiceDraft } from '@nano/contracts';
import { useLocalSearchParams, type Href } from 'expo-router';
import { z } from 'zod';
import { FAQBlock, PhotoFrame, PriceTag, RichText, ServiceCard, Text } from '../../../../components';
import { t } from '../../../../i18n';
import { useStaffQuery } from '../../../../staff/api';
import { usePhotoSource } from '../../../../staff/PhotoField';
import { PreviewFrame } from '../../../../staff/PreviewFrame';
import { previewDraftOf } from '../../../../staff/previewDraft';

/**
 * `/staff/services/[id]/preview` — the STF-03 / STF-40 eye (R4-STF-3): the treatment as customers would see this
 * draft — the TRT-02 list row and the TRT-05 page blocks (photo, category, name, price, description, FAQ). Never the
 * live customer page. Nothing is published here.
 */
export default function ServicePreview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const local = previewDraftOf(`services:${id}`) as ServiceDraft | null;
  const item = useStaffQuery(['services', 'item', id], `/v1/staff/services/${encodeURIComponent(id ?? '')}`, staffServiceSchema, !!id && !local && id !== 'new');
  const categories = useStaffQuery(['categories'], '/v1/staff/categories', z.array(categoryRowSchema));
  const d = local ?? item.data?.draft ?? null;
  const photo = usePhotoSource(d?.photo);
  const category = d ? categories.data?.find((c) => c.id === d.categoryId)?.name : undefined;
  const faq = (d?.faq ?? []).filter((x) => x.q.trim() && x.a.trim());
  return (
    <PreviewFrame bannerBody={t('svc.previewNote')} back={`/staff/services/${id}` as Href}>
      {d ? (
        <>
          <ServiceCard layout="row" category={category} name={d.name || t('stf.newService')} duration={d.durationLabel} price={d.price} consultation={d.price.kind === 'consultation'} photoSource={photo} onPress={() => undefined} />
          <PhotoFrame source={photo ?? undefined} alt={d.name} ratio="16 / 10" />
          {category ? (
            <Text variant="overline" tone="inkMuted">
              {category}
            </Text>
          ) : null}
          <Text variant="titleLg">{d.name || t('stf.newService')}</Text>
          <PriceTag {...d.price} size="lg" />
          {d.description ? <RichText variant="body">{d.description}</RichText> : null}
          {faq.length ? <FAQBlock items={faq} /> : null}
        </>
      ) : null}
    </PreviewFrame>
  );
}

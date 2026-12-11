import { Stack, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { BookingStepper, Button, GiftCard, GiftDesignPicker, Screen, Text } from '../../../components';
import { t } from '../../../i18n';
import { defaultGiftCents, designName, GIFT_STEPS, giftDraft, useGiftDraft } from '../../../payments/giftDraft';
import { useSettings } from '../../../settings/useSettings';

/** `/wallet/gift/design` — WAL-13 (selected, loading; WALT 13). Designs come from settings; guests may start a gift. */
export default function GiftDesign() {
  const router = useRouter();
  const draft = useGiftDraft();
  const gift = useSettings().data?.data.settings.gift;
  const designs = (gift?.designs ?? []).map((key) => ({ key, name: designName(key) }));
  // The preview shows the chosen face with the value picked so far, or the preset WAL-08 starts on (N-PAY-9).
  const previewCents = draft.amountCents ?? defaultGiftCents(gift?.presetsCAD ?? []) ?? 0;
  // WAL-13 opens with a design selected (board `sel: 'birthday'`): the first design once settings load, so Continue
  // is only disabled while loading (Button README: no unexplained disabled state).
  const first = gift?.designs[0];
  useEffect(() => {
    if (first && giftDraft.get().design === null) giftDraft.set({ design: first });
  }, [first]);
  return (
    <>
      <Stack.Screen options={{ title: t('gift.designTitle'), headerBackTitle: t('wal.title') }} />
      <Screen
        topInset={false}
        footer={
          <Button size="lg" fullWidth disabled={!gift} onPress={() => router.push('/wallet/gift/value')}>
            {t('pay.continue')}
          </Button>
        }
      >
        <BookingStepper steps={GIFT_STEPS.map((step) => t(step))} current={0} />
        <Text variant="titleMd" accessibilityRole="header">
          {t('gift.design')}
        </Text>
        <Text variant="body" tone="inkMuted">
          {t('gift.designBody')}
        </Text>
        <GiftDesignPicker
          designs={gift ? designs : [{ key: 'a', name: '' }, { key: 'b', name: '' }, { key: 'c', name: '' }]}
          selected={draft.design}
          loading={!gift}
          onSelect={(key) => giftDraft.set({ design: key })}
        />
        {draft.design && gift ? <GiftCard amount={previewCents / 100} design={draft.design} code={t('gift.preview')} sample /> : null}
      </Screen>
    </>
  );
}

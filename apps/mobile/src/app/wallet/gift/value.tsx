import { radius, space } from '@nano/design-tokens';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { BookingStepper, Button, GiftCard, Screen, Text, TextField } from '../../../components';
import { t } from '../../../i18n';
import { customGiftCents, defaultGiftCents, GIFT_STEPS, giftDraft, typedGiftDollars, useGiftDraft } from '../../../payments/giftDraft';
import { useSettings } from '../../../settings/useSettings';
import { useTheme } from '../../../theme/ThemeProvider';
import { useColumns } from '../../../components/grid';
import { FocusPressable } from '../../../components/press';

/** `/wallet/gift/value` — WAL-08 (preset, custom, error). Amounts and range are settings (A7); no expiry (BC). */
export default function GiftValue() {
  const router = useRouter();
  const { colors } = useTheme();
  const draft = useGiftDraft();
  const gift = useSettings().data?.data.settings.gift;
  const presets = gift?.presetsCAD ?? [];
  const [custom, setCustom] = useState(() => (draft.amountCents && !presets.includes(draft.amountCents / 100) ? String(draft.amountCents / 100) : ''));
  const [error, setError] = useState<string>();
  // WAL-08 `repeat(4, minmax(0, 1fr)); gap: 8px`: the same tile width whatever the number of presets.
  const grid = useColumns(4, space['2'], '23%');
  // WAL-08 preset: a fresh draft starts on the default preset (the one WAL-13 previewed), so Continue is ready.
  useEffect(() => {
    const start = defaultGiftCents(presets);
    if (giftDraft.get().amountCents === null && !custom.trim() && start !== null) giftDraft.set({ amountCents: start });
    // Only on arrival: clearing a typed amount later leaves nothing chosen (WP-12).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presets.length]);
  if (!draft.design) return <Redirect href="/wallet/gift/design" />;
  const [min, max] = gift?.customRangeCAD ?? [25, 500];
  const typed = custom.trim() ? customGiftCents(custom, min, max) : null;
  const rangeError = t('gift.customError', { min, max });

  const next = () => {
    if (custom.trim()) {
      if (typed === null) {
        setError(rangeError);
        return;
      }
      giftDraft.set({ amountCents: typed });
    }
    router.push('/wallet/gift/recipient');
  };
  // WP-12: the amount is the preset picked or the typed one; a cleared field leaves nothing chosen. The preview shows
  // what is typed even out of range (WAL-08 error: $600 with the error), never $0 for a number.
  const typedDollars = custom.trim() ? typedGiftDollars(custom) : null;
  const amountCents = custom.trim() ? (typedDollars === null ? null : Math.round(typedDollars * 100)) : draft.amountCents;

  return (
    <>
      <Stack.Screen options={{ title: t('gift.title'), headerBackTitle: t('wal.title') }} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Screen
          topInset={false}
          footer={
            <Button size="lg" fullWidth disabled={!!error || (!custom.trim() && !draft.amountCents)} onPress={next}>
              {t('pay.continue')}
            </Button>
          }
        >
          <BookingStepper steps={GIFT_STEPS.map((step) => t(step))} current={1} />
          <GiftCard amount={(amountCents ?? 0) / 100} design={draft.design} code={t('gift.preview')} />
          {/* WAL-08: tiles only in the preset state; a typed amount hides them (custom and error states). */}
          {!custom.trim() ? (
            <View style={styles.tiles} onLayout={grid.onLayout} accessibilityRole="radiogroup" accessibilityLabel={t('gift.value')}>
              {presets.map((v) => {
                const on = draft.amountCents === v * 100;
                return (
                  <FocusPressable
                    key={v}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      setCustom('');
                      setError(undefined);
                      giftDraft.set({ amountCents: v * 100 });
                    }}
                    style={[styles.tile, grid.cell, { backgroundColor: on ? colors.surfaceTint : colors.surface, borderColor: on ? colors.primary : colors.line, borderWidth: on ? 2 : 1.5 }]}
                  >
                    <Text variant="headline">{`$${v}`}</Text>
                  </FocusPressable>
                );
              })}
            </View>
          ) : null}
          <TextField
            label={t('gift.custom')}
            placeholder={t('gift.customPlaceholder', { min, max })}
            value={custom}
            onChangeText={(v) => {
              setCustom(v);
              // A typed amount replaces the preset; clearing it leaves nothing chosen (no hidden old amount).
              giftDraft.set({ amountCents: null });
              // Live check (WAL-08 error): above the range or not a whole number can't be fixed by typing more;
              // below the minimum is only flagged on Continue, while more digits may still come.
              const dollars = v.trim() ? typedGiftDollars(v) : null;
              setError(v.trim() && (dollars === null || !Number.isInteger(dollars) || dollars > max) ? rangeError : undefined);
            }}
            error={error}
            helper={t('gift.noExpiry')}
            keyboardType="number-pad"
            maxLength={5}
            optional
          />
        </Screen>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
  tile: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
});

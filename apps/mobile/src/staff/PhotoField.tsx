import { mediaSchema, type Media } from '@nano/contracts';
import { space } from '@nano/design-tokens';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { z } from 'zod';
import { Chip, FormSection, ImagePicker, type ImagePickerState } from '../components';
import { getEnv } from '../config/env';
import { imageFor } from '../content/images';
import { t } from '../i18n';
import { useStaffQuery } from './api';

/** What a photo value shows: a library item from the API, or a built-in photo bundled with the app (R4-DS-2/5). */
export function usePhotoSource(value: string | null | undefined): ImageSourcePropType | null {
  const api = getEnv().apiUrl;
  if (!value) return null;
  if (value.startsWith('media:')) return api ? { uri: `${api}/v1/media/${value.slice(6)}` } : null;
  return imageFor(value) ?? null;
}

/** The ImagePicker state for a chosen Media item: rights and alt text gate publishing (STF-36). */
export function pickState(m: Media | undefined): ImagePickerState {
  if (!m) return 'empty';
  if (!m.rightsConfirmed) return 'rights';
  if (!m.altText) return 'alt';
  if (m.width !== null && m.width < 1050) return 'small';
  return 'uploaded';
}

/**
 * STF-16/22/06 "Photo" section (N-SEL-5, N-DS-6): the chosen photo in an ImagePicker plus the library to pick from.
 * `value` is a `media:<id>` reference (or a legacy built-in key, kept as is).
 */
export function PhotoField({
  value,
  onChange,
  disabled,
  error,
  ratio = 16 / 10,
  label = t('svc.photo'),
  open = true,
  complete,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
  disabled?: boolean;
  error?: string;
  ratio?: number;
  label?: string;
  open?: boolean;
  complete?: boolean;
}) {
  const media = useStaffQuery(['media', 'active'], '/v1/staff/media', z.array(mediaSchema));
  const id = value?.startsWith('media:') ? value.slice(6) : null;
  const chosen = media.data?.find((m) => m.id === id);
  const source = usePhotoSource(value);
  const summary = chosen ? [chosen.filename, chosen.altText ? t('photo.altAdded') : t('photo.altMissing')].join(' · ') : value && !id ? value : t('svc.photoNone');
  return (
    <FormSection title={label} summary={summary} open={open} error={error} complete={complete}>
      <ImagePicker
        source={source}
        state={chosen ? pickState(chosen) : source ? 'uploaded' : 'empty'}
        label={label}
        alt={chosen?.altText ?? undefined}
        ratio={ratio}
      />
      <View style={styles.chips}>
        <Chip selected={!value} disabled={disabled} onPress={() => onChange(null)}>
          {t('svc.photoNone')}
        </Chip>
        {value && !id ? <Chip selected>{value}</Chip> : null}
        {(media.data ?? [])
          .filter((m) => m.status === 'active')
          .map((m) => (
            <Chip key={m.id} selected={id === m.id} disabled={disabled} onPress={() => onChange(`media:${m.id}`)}>
              {m.altText ?? m.filename}
            </Chip>
          ))}
      </View>
    </FormSection>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] },
});

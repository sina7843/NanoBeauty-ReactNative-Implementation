import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { OpenNowBanner, Screen, SupportContext } from '../../components';
import { hoursLabel, isOpenNow } from '../../content/clinic';
import { t } from '../../i18n';
import { backTitleParam } from '../../navigation/headerOptions';
import { useSettings } from '../../settings/useSettings';

/**
 * `/support/contact` — SUP-03 contextual help (SUP 02–04): the reference travels with the person so they don't
 * explain from scratch. Open/closed is only claimed when the clinic has published its hours.
 */
export default function SupportContact() {
  const router = useRouter();
  const params = useLocalSearchParams<{ reference?: string; topic?: string; back?: string }>();
  // Display only; accept reference-shaped values so a link can't inject arbitrary text.
  const reference = /^[A-Z0-9-]{4,24}$/.test(params.reference ?? '') ? params.reference : undefined;
  const topic = params.topic && params.topic.length <= 60 ? params.topic : undefined;
  const settings = useSettings().data?.data;
  const [now] = useState(() => Date.now());
  const hours = settings?.settings.clinicHours ?? null;
  const open = settings ? isOpenNow(hours, settings.clinic.timezone, now) : null;
  const reply = settings?.clinic.supportReplyTime;
  return (
    <>
      <Stack.Screen options={{ title: t('sup.contactTitle'), headerBackTitle: backTitleParam(params.back) }} />
      <Screen topInset={false}>
        <SupportContext
          topic={topic ?? t('support.generalTopic')}
          reference={reference}
          hours={hoursLabel(hours) ?? t('sup.hoursPending')}
          response={reply ? t('sup.replies', { time: reply }) : undefined}
          phone={settings?.clinic.phone ?? null}
          textLine={settings?.clinic.textLine ?? null}
          // NG-BV-12: the question keeps this screen's topic and reference; SUP-05 Done comes back here.
          onAsk={() => {
            const context = { ...(reference ? { reference } : {}), ...(topic ? { topic } : {}) };
            const query = Object.entries(context).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
            router.push({ pathname: '/support/ask', params: { ...context, from: query ? `/support/contact?${query}` : '/support/contact' } });
          }}
          sample={!!settings?.settings.sample}
        />
        {/* SUP-03: the open/closed Banner sits below the card (NG-BV-11). */}
        <OpenNowBanner open={open} />
      </Screen>
    </>
  );
}

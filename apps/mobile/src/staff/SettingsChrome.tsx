import { Banner, EditConflict } from '../components';
import { t } from '../i18n';
import { savedWhen } from '../i18n/format';
import { useSettings } from '../settings/useSettings';
import type { ConflictInfo, SaveProblem } from './api';

/**
 * STF-17/31/32 states for settings screens: conflict (load latest), offline (read only), the server's reason for a
 * refusal or a field it can't take (NG-ST-5), a failed save, the warning to act on (STF-31 "Closure overlaps
 * bookings", NG-ST-24 c) and the saved notice. Settings edits are not kept on the phone, so the failed copy says so.
 */
export function SettingsBanners({
  problem,
  notice,
  warning,
  reload,
  message,
  conflict,
}: {
  problem: SaveProblem | null;
  notice: string | null;
  warning?: string | null;
  reload: () => unknown;
  message?: string | null;
  /** Who saved the newer settings and when (409), for EditConflict. */
  conflict?: ConflictInfo;
}) {
  const tz = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  return (
    <>
      {problem === 'conflict' ? (
        <EditConflict who={conflict?.by} when={conflict?.at ? savedWhen(conflict.at, tz) : undefined} onReview={reload} />
      ) : problem === 'offline' ? (
        <Banner tone="offline" title={t('stf.offline')}>
          {t('stf.offlineBody')}
        </Banner>
      ) : problem === 'refused' ? (
        <Banner tone="danger" title={t('stf.refused')}>
          {message ?? t('error.body')}
        </Banner>
      ) : problem === 'invalid' ? (
        <Banner tone="danger" title={t('stf.checkFields')}>
          {message ?? t('error.body')}
        </Banner>
      ) : problem ? (
        <Banner tone="danger" title={t('stf.saveFailed')}>
          {t('stf.saveFailedSettings')}
        </Banner>
      ) : null}
      {warning ? (
        <Banner tone="warning" title={t('rules.overlapTitle')}>
          {warning}
        </Banner>
      ) : null}
      {notice ? (
        <Banner tone="success" title={t('stf.saved')}>
          {notice}
        </Banner>
      ) : null}
    </>
  );
}

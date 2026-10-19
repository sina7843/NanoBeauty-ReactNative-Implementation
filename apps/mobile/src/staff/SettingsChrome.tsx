import { Banner, EditConflict } from '../components';
import { t } from '../i18n';
import { savedWhen } from '../i18n/format';
import { useSettings } from '../settings/useSettings';
import type { ConflictInfo, SaveProblem } from './api';

/** STF-31 states for settings screens: conflict (load latest), offline (read only), save failed, and the server's notice. */
export function SettingsBanners({
  problem,
  notice,
  reload,
  message,
  conflict,
}: {
  problem: SaveProblem | null;
  notice: string | null;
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
      ) : problem ? (
        <Banner tone="danger" title={t('stf.saveFailed')}>
          {t('stf.saveFailedBody')}
        </Banner>
      ) : null}
      {notice ? <Banner tone="success" title={t('stf.saved')}>{notice}</Banner> : null}
    </>
  );
}

import type { ConfirmKind } from '../components/Overlay';
import { t } from '../i18n';
import type { EntityPlural } from './useEntityEditor';

/**
 * STF-39: what archiving or restoring each kind of item affects, listed in the confirm dialog (NG-ST-24 h).
 * Restore always comes back as a draft; delete removes a never-published draft and affects nothing else.
 */
export function affectsFor(plural: EntityPlural, kind: ConfirmKind): string[] {
  if (kind === 'restore') return [t('confirm.restore.draft')];
  if (kind !== 'archive') return [];
  const byKind: Partial<Record<EntityPlural, string[]>> = {
    packages: [t('affects.pkg.owners'), t('svc.affects.links')],
    campaigns: [t('affects.cmp.home'), t('svc.affects.links')],
    'promo-codes': [t('affects.promo.code'), t('affects.promo.used')],
    professionals: [t('affects.pro.hidden')],
    articles: [t('affects.art.hub')],
  };
  return byKind[plural] ?? [];
}

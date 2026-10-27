import { t } from '../../i18n';
import { ValueFinder } from '../../staff/ValueFinder';

/** `/staff/lookup` — STF-11: read-only view of a person's or a gift code's value. */
export default function Lookup() {
  return <ValueFinder title={t('lookup.title')} redeem={false} />;
}

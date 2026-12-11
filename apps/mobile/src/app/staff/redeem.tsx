import { useLocalSearchParams } from 'expo-router';
import { t } from '../../i18n';
import { DepositApply } from '../../staff/DepositApply';
import { ValueFinder } from '../../staff/ValueFinder';

/**
 * `/staff/redeem` — STF-25: find → choose → confirm → ledger entry → receipt. `?kind=deposit&customer=&deposit=`
 * (STF-27 "Apply to today's visit", NANO-16) applies a paid deposit instead.
 */
export default function Redeem() {
  const { q, by, kind, customer, deposit } = useLocalSearchParams<{ q?: string; by?: string; kind?: string; customer?: string; deposit?: string }>();
  if (kind === 'deposit' && typeof customer === 'string' && typeof deposit === 'string') return <DepositApply customerId={customer} depositId={deposit} />;
  return <ValueFinder title={t('redeem.titleDesk')} redeem initialQuery={typeof q === 'string' ? q.slice(0, 40) : undefined} initialBy={by === 'reference' ? 'reference' : 'phone'} />;
}

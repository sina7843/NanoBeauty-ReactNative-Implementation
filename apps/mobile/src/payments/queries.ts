import {
  historyResponseSchema,
  instrumentDetailSchema,
  methodsResponseSchema,
  orderMethodsQuerySchema,
  orderSchema,
  receiptSchema,
  walletDepositsSchema,
  walletSchema,
  type HistoryItem,
  type Order,
} from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { Platform } from 'react-native';
import type { z } from 'zod';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthProvider';
import { loadCached, type Cached } from '../content/cache';
import { t } from '../i18n';
import { money, moneyExact } from '../i18n/format';
import { PRIVATE_PREFIX } from '../lib/private-cache';

/** "$1,200" / "$49.50" from integer cents (the API never sends floats for money; D-QA-11). */
export const cents = (value: number) => money(value / 100);
/** "$1,200.00": totals, Pay buttons, receipts and ledger lines, where the boards show cents (D-N13-12). */
export const centsExact = (value: number) => moneyExact(value / 100);

const noRetry = (count: number, error: unknown) => !(error instanceof ApiError && ['not_found', 'unauthorized', 'forbidden', 'conflict'].includes(error.code)) && count < 2;

export function useAuthed<T>(key: readonly unknown[], path: string, schema: z.ZodType<T>, enabled = true) {
  const { status, session } = useAuth();
  return useQuery({
    queryKey: key,
    queryFn: async () => schema.parse((await session.authed(path)).body),
    enabled: enabled && status === 'signedIn',
    retry: noRetry,
  });
}

/**
 * WAL-01. Server-confirmed balances only; an offline copy is labelled with its time (never edited locally) and
 * wiped on sign-out with the other `nano.private.*` keys.
 */
export function useWallet(enabled = true) {
  const { status, session } = useAuth();
  return useQuery({
    queryKey: ['wallet'],
    queryFn: () => loadCached(`${PRIVATE_PREFIX}wallet`, '/v1/wallet', walletSchema, AsyncStorage, (path, init) => session.authed(path, init), undefined, 7 * 24 * 3600_000),
    enabled: enabled && status === 'signedIn',
    staleTime: (q) => ((q.state.data as Cached<unknown> | undefined)?.source === 'cache' ? 0 : 30_000),
    retry: noRetry,
  });
}

/** WP-10: WAL-06 "Show" filter. The server ids are `order:…` (payments), `refund:…` and `ledger:…` (wallet moves). */
export type HistoryFilter = 'all' | 'payments' | 'refunds';
export function historyKind(h: Pick<HistoryItem, 'id'>): 'payment' | 'refund' | 'move' {
  return h.id.startsWith('order:') ? 'payment' : h.id.startsWith('refund:') ? 'refund' : 'move';
}
/** PAY-01/02/03 summary caption: the gift's "For Sara · sent by text", a prepayment's treatment line, else the package name (NG-WP-other c). */
export const orderCaption = (o: Pick<Order, 'kind' | 'title' | 'detail' | 'plan'>) => {
  if (o.kind !== 'deposit') return o.kind === 'gift' && o.detail ? o.detail : o.title;
  const treatment = o.detail ?? o.title;
  return o.plan === 'full' ? t('pay.full.caption', { treatment }) : o.plan === 'financed' ? treatment : t('pay.deposit.caption', { treatment });
};
/** PAY-01/02 summary label (F2): "Deposit", "Pay in full", "Pay over time", "Package" or "Gift card". */
export const orderKindLabel = (o: Pick<Order, 'kind' | 'plan'>) =>
  o.kind === 'deposit' ? (o.plan === 'full' ? t('pay.full.kind') : o.plan === 'financed' ? t('pay.over.kind') : t('pay.deposit.kind')) : o.kind === 'package' ? t('pkg.title') : t('gc.title');

/** WAL-06 (NG-WP-10): gift card → gift, package → package, refund → arrow-clockwise, anything else → receipt. */
export function historyIcon(h: Pick<HistoryItem, 'id' | 'itemKind'>): 'gift' | 'package' | 'arrow-clockwise' | 'receipt' | 'hourglass-medium' | 'check-circle' {
  if (historyKind(h) === 'refund') return 'arrow-clockwise';
  // WAL-06 (NANO-16): an e-Transfer waiting for the clinic (hourglass) and a deposit applied at the visit (check).
  if (h.id.startsWith('etransfer:')) return 'hourglass-medium';
  if (h.itemKind === 'deposit' && h.id.startsWith('ledger:')) return 'check-circle';
  return h.itemKind === 'gift_card' ? 'gift' : h.itemKind === 'package' ? 'package' : 'receipt';
}
export function filterHistory<T extends Pick<HistoryItem, 'id'>>(items: T[], filter: HistoryFilter): T[] {
  if (filter === 'all') return items;
  const kind = filter === 'payments' ? 'payment' : 'refund';
  return items.filter((h) => historyKind(h) === kind);
}

export const useInstrument = (id: string | undefined) => useAuthed(['wallet', 'instrument', id], `/v1/wallet/instruments/${encodeURIComponent(id ?? '')}`, instrumentDetailSchema, !!id);
export const useHistory = () => useAuthed(['wallet', 'history'], '/v1/wallet/history', historyResponseSchema);
/** WAL-01 deposit row and WAL-14 (NANO-16): deposits with their ledger status and an e-Transfer waiting for the clinic. */
export const useDeposits = (enabled = true) => useAuthed(['wallet', 'deposits'], '/v1/wallet/deposits', walletDepositsSchema, enabled);
export const useOrder = (id: string | undefined) => useAuthed(['order', id], `/v1/orders/${encodeURIComponent(id ?? '')}`, orderSchema, !!id);
/** The contract's query (orderMethodsQuerySchema): Apple Pay only on iOS, Google Pay only on Android. */
const methodsQuery = orderMethodsQuerySchema.parse({ platform: Platform.OS === 'ios' ? 'ios' : 'android' });
export const useMethods = (orderId: string | undefined) => useAuthed(['methods', orderId], `/v1/orders/${encodeURIComponent(orderId ?? '')}/methods?platform=${methodsQuery.platform}`, methodsResponseSchema, !!orderId);
export const useReceipt = (orderId: string | undefined) => useAuthed(['receipt', orderId], `/v1/receipts/${encodeURIComponent(orderId ?? '')}`, receiptSchema, !!orderId);

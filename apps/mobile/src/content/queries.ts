import {
  articleSchema,
  catalogSchema,
  homeContentSchema,
  offerResponseSchema,
  packagesResponseSchema,
  policySchema,
  resultsResponseSchema,
  supportHubSchema,
} from '@nano/contracts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { z } from 'zod';
import { ApiError } from '../api/client';
import { loadCached, type Cached } from './cache';
import { shownPrice, useServerNow } from './offerClock';

const FIVE_MIN = 5 * 60_000;
/** Offline copies are shown for up to a week; older ones are dropped (content and consent may have changed). */
const MAX_OFFLINE_AGE = 7 * 24 * 3600_000;

/** Public content: cached for offline reads, revalidated on focus; mutations never use these hooks. */
function useContent<T>(key: string, path: string, schema: z.ZodType<T>, enabled = true) {
  return useQuery({
    queryKey: ['content', key],
    queryFn: () => loadCached(`nano.content.${key}`, path, schema, AsyncStorage, undefined, undefined, MAX_OFFLINE_AGE),
    // A saved copy shown because the network failed is stale at once, so it's replaced as soon as possible.
    staleTime: (q) => ((q.state.data as Cached<T> | undefined)?.source === 'cache' ? 0 : FIVE_MIN),
    // A 404 is an answer (removed or unknown item), not a reason to keep retrying.
    retry: (count, error) => !(error instanceof ApiError && error.code === 'not_found') && count < 2,
    enabled,
  });
}

/**
 * The catalogue with each treatment's shown price worked out by server time (R4-TRT-1): every screen reads
 * `service.price` and gets the promo only while it is live, the regular price once it has ended.
 */
export function useCatalog() {
  const q = useContent('catalog', '/v1/catalog', catalogSchema);
  const now = useServerNow(q.data?.data.serverTime, q.data?.savedAt);
  const data = useMemo(
    () => (q.data ? { ...q.data, data: { ...q.data.data, services: q.data.data.services.map((s) => ({ ...s, price: shownPrice(s, now) })) } } : q.data),
    [q.data, now],
  );
  // Same query result, only the shown prices differ (keeps the UseQueryResult union for ContentGate).
  return { ...q, data } as typeof q;
}
export const useHomeContent = () => useContent('home', '/v1/content/home', homeContentSchema);
export const useOffer = (id: string | undefined) => useContent(`offer.${id}`, `/v1/offers/${encodeURIComponent(id ?? '')}`, offerResponseSchema, !!id);
export const useSupportHub = () => useContent('support', '/v1/support', supportHubSchema);
export const useArticle = (id: string | undefined) =>
  useContent(`article.${id}`, `/v1/support/articles/${encodeURIComponent(id ?? '')}`, articleSchema, !!id);
export const usePolicy = (id: string | undefined) => useContent(`policy.${id}`, `/v1/policies/${encodeURIComponent(id ?? '')}`, policySchema, !!id);
/** WAL-07 package list (public; prices are the clinic's sample list until confirmed). */
export const usePackages = () => useContent('packages', '/v1/packages', packagesResponseSchema);
/** RES-01 and the TRT-05 "Before and after" row: pairs with written consent on file (D-QA-64). */
export const useResults = () => useContent('results', '/v1/results', resultsResponseSchema);

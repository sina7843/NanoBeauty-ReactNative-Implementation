import { inboxPageSchema } from '@nano/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, EmptyState, ListGroup, QueueItem, SegmentedControl, Skeleton, type QueueStatus } from '../../../components';
import { t } from '../../../i18n';
import { sinceLabel } from '../../../i18n/format';
import { goDenied } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';

/** STF-29 filter set (ST-21): one chip per status. */
const FILTERS = ['new', 'in_progress', 'waiting', 'done'] as const;
const LABEL = { new: 'inbox.status.new', in_progress: 'inbox.status.in_progress', waiting: 'inbox.waiting', done: 'inbox.status.done' } as const;
const QUEUE: Record<(typeof FILTERS)[number], QueueStatus> = { new: 'new', in_progress: 'progress', waiting: 'waiting', done: 'done' };

/**
 * `/staff/inbox` — STF-29: Ask-us questions from customers. Each filter asks the server for that status, newest
 * first and paged, so older open questions are never cut off (NG-ST-11).
 */
export default function Inbox() {
  const router = useRouter();
  const { status, session } = useAuth();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('new');
  const list = useInfiniteQuery({
    queryKey: ['staff', 'inbox', filter],
    queryFn: async ({ pageParam }) =>
      inboxPageSchema.parse((await session.authed(`/v1/staff/inbox?status=${filter}${pageParam ? `&before=${encodeURIComponent(pageParam)}` : ''}`)).body),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    enabled: status === 'signedIn',
  });
  useEffect(() => {
    if (list.error) goDenied(list.error);
  }, [list.error]);
  const items = list.data?.pages.flatMap((p) => p.items);
  return (
    <StaffScreen title={t('stf.inbox')}>
      <SegmentedControl label={t('stf.inbox')} options={FILTERS.map((f) => t(LABEL[f]))} value={t(LABEL[filter])} onChange={(v) => setFilter(FILTERS.find((f) => t(LABEL[f]) === v)!)} />
      {items ? (
        items.length ? (
          <>
            <ListGroup>
              {items.map((m) => (
                <QueueItem
                  key={m.id}
                  icon="chat-circle-text"
                  title={`${m.customer}: ${m.preview}`}
                  subtitle={[m.topic, m.reference, m.about ? t('support.about', { reference: m.about }) : null].filter(Boolean).join(' · ')}
                  status={QUEUE[m.status]}
                  since={sinceLabel(m.createdAt)}
                  onPress={() => router.push(`/staff/inbox/${m.id}` as Href)}
                />
              ))}
            </ListGroup>
            {list.hasNextPage ? (
              <Button variant="secondary" fullWidth loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()}>
                {t('inbox.more')}
              </Button>
            ) : null}
          </>
        ) : (
          <EmptyState title={t('inbox.empty')} />
        )
      ) : list.isError ? (
        <Banner tone="danger" title={t('error.title')}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

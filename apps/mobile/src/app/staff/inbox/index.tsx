import { inboxPageSchema } from '@nano/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAuth } from '../../../auth/AuthProvider';
import { Banner, Button, Chip, EmptyState, ListGroup, QueueItem, SearchField, Skeleton, type IconName, type QueueStatus } from '../../../components';
import { space } from '@nano/design-tokens';
import { StyleSheet, View } from 'react-native';
import { t } from '../../../i18n';
import { sinceLabel } from '../../../i18n/format';
import { goDenied } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';
import { useSettings } from '../../../settings/useSettings';

/** STF-29 filter set (ST-21): one chip per status. */
const FILTERS = ['new', 'in_progress', 'waiting', 'done'] as const;
const LABEL = { new: 'inbox.status.new', in_progress: 'inbox.status.in_progress', waiting: 'inbox.chip.waiting', done: 'inbox.status.done' } as const;
const QUEUE: Record<(typeof FILTERS)[number], QueueStatus> = { new: 'new', in_progress: 'progress', waiting: 'waiting', done: 'done' };

/**
 * R5-STF-13: STF-29 icon per topic (Ask us → chat-circle-text, Payment → receipt, Gift card → gift). Topics are the
 * clinic's free-text Ask-us topics or the screen the customer came from, so this reads the words, chat by default.
 */
export function topicIcon(topic: string): IconName {
  const words = topic.toLowerCase();
  if (/gift/.test(words)) return 'gift';
  if (/pay|refund|receipt|deposit|transfer|charge/.test(words)) return 'receipt';
  if (/book|visit|appointment/.test(words)) return 'calendar-blank';
  return 'chat-circle-text';
}

/**
 * `/staff/inbox` — STF-29: Ask-us questions from customers. Each filter asks the server for that status, newest
 * first and paged, so older open questions are never cut off (NG-ST-11).
 */
export default function Inbox() {
  // STF-29 empty: the reply time from the clinic's settings; dropped when unset (D-QA-31).
  const reply = useSettings().data?.data.clinic.supportReplyTime;
  const router = useRouter();
  const { status, session } = useAuth();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('new');
  const [q, setQ] = useState('');
  const term = q.trim();
  const list = useInfiniteQuery({
    queryKey: ['staff', 'inbox', filter, term],
    queryFn: async ({ pageParam }) =>
      inboxPageSchema.parse((await session.authed(`/v1/staff/inbox?status=${filter}${term ? `&q=${encodeURIComponent(term)}` : ''}${pageParam ? `&before=${encodeURIComponent(pageParam)}` : ''}`)).body),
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
      {/* STF-29: search above the status chips (N-STF-22, N-STF-2). */}
      <SearchField value={q} onChangeText={setQ} placeholder={t('inbox.search')} />
      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip key={f} icon={filter === f ? 'check' : undefined} selected={filter === f} onPress={() => setFilter(f)}>
            {t(LABEL[f])}
          </Chip>
        ))}
      </View>
      {items ? (
        items.length ? (
          <>
            <ListGroup>
              {items.map((m) => (
                <QueueItem
                  key={m.id}
                  icon={topicIcon(m.topic)}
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
          term ? (
            <EmptyState icon="magnifying-glass" title={t('stf.nothingHere')} />
          ) : (
            <EmptyState icon="tray" title={t('inbox.clearTitle')}>
              {reply ? t('inbox.clearBody', { time: reply }) : t('inbox.clearBodyNoTime')}
            </EmptyState>
          )
        )
      ) : list.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => list.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}
    </StaffScreen>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space['2'] } });

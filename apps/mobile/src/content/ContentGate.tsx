import type { UseQueryResult } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { ApiError } from '../api/client';
import { useContext, type ReactNode } from 'react';
import { Banner, Button, InScreenContext, Screen, ScreenNoticeContext, Skeleton } from '../components';
import { t } from '../i18n';
import { OLD_LINK_HREF } from '../navigation/routes';
import type { Cached } from './cache';

/**
 * Standard loading / error / offline-copy states for public content (guideline 09). A saved copy is always
 * labelled as such; with no copy at all the screen says it couldn't load and offers a retry — never a guess.
 */
export function ContentGate<T>({
  query,
  children,
  skeleton = <Skeleton lines={3} />,
  offlineBanner = true,
  inline = false,
}: {
  query: UseQueryResult<Cached<T>>;
  children: (data: T) => ReactNode;
  skeleton?: ReactNode;
  offlineBanner?: boolean;
  /** Already inside a content column that isn't a Screen (a Sheet, TRT-04's own scroll view): render banners in place. */
  inline?: boolean;
}) {
  // NG-FE-3: banners sit inside the screen's 20 pt gutter. Inside a Screen they render in place; above one (the
  // child renders its own Screen) they are handed to that Screen, which shows them first in its column.
  const inScreen = useContext(InScreenContext) || inline;
  if (query.data) {
    const notice =
      offlineBanner && query.data.source === 'cache' ? (
        <Banner tone="offline" title={t('offline.title')}>
          {t('offline.banner')}
        </Banner>
      ) : null;
    return inScreen ? (
      <>
        {notice}
        {children(query.data.data)}
      </>
    ) : (
      <ScreenNoticeContext.Provider value={notice}>{children(query.data.data)}</ScreenNoticeContext.Provider>
    );
  }
  // Unknown or unpublished items (old offer, article or policy link) land on Home with the note (LEG 07).
  if (query.error instanceof ApiError && query.error.code === 'not_found') return <Redirect href={OLD_LINK_HREF} />;
  if (query.isError) {
    const failed = (
      <Banner
        tone="danger"
        title={t('error.title')}
        action={
          <Button variant="secondary" size="sm" onPress={() => query.refetch()}>
            {t('error.retry')}
          </Button>
        }
      >
        {t('error.body')}
      </Banner>
    );
    return inScreen ? failed : <Screen topInset={false}>{failed}</Screen>;
  }
  return <>{skeleton}</>;
}

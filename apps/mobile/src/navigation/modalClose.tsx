import { useRouter } from 'expo-router';
import { Button } from '../components';
import { t } from '../i18n';
import { useIsStackRoot } from './headerOptions';

/**
 * NG-BV-5: header options for a booking-modal screen that can be the modal's first screen (BKG-12 from Visits / Home,
 * BKG-08 after BKG-12's redirect). There it draws a "Close" that leaves the modal; deeper in the stack the native back
 * stays. Back on the root leaves the modal (parent stack), or lands on Home when nothing is under it (deep link).
 */
export function useModalClose(): { headerLeft?: () => React.ReactNode } {
  const router = useRouter();
  const root = useIsStackRoot();
  if (!root) return {};
  return {
    headerLeft: () => (
      <Button variant="tertiary" size="sm" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}>
        {t('common.close')}
      </Button>
    ),
  };
}

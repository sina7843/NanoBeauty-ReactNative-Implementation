import { Stack } from 'expo-router';
import { Screen, Skeleton } from '../../../components';
import { t } from '../../../i18n';

/**
 * `/pay/etransfer/status` — PAY-11 "e-Transfer status" (NANO-16). Placeholder from phase 4a so PAY-01 (409
 * ETRANSFER_PENDING) and BKG-12 (e-Transfer waiting, gate `confirm`) have a typed route; phase 4b replaces it with the
 * real screen polling GET /v1/prepay/status (`usePrepayStatus`). A loading skeleton only, never a fake confirmation.
 */
export default function PayEtransferStatus() {
  return (
    <>
      <Stack.Screen options={{ title: t('pay.method.etransfer') }} />
      <Screen topInset={false}>
        <Skeleton lines={4} media={false} />
      </Screen>
    </>
  );
}

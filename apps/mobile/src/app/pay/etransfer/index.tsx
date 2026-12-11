import { Stack } from 'expo-router';
import { Screen, Skeleton } from '../../../components';
import { t } from '../../../i18n';

/**
 * `/pay/etransfer?order=` — PAY-10 "Pay by e-Transfer" (NANO-16). Placeholder from phase 4a so PAY-01's e-Transfer row
 * has a typed route; phase 4b replaces it with the real screen (POST /v1/prepay/orders/:order/etransfer). Shows a
 * loading skeleton only: never an amount, email or code it doesn't have, and never a success.
 */
export default function PayEtransfer() {
  return (
    <>
      <Stack.Screen options={{ title: t('pay.method.etransfer') }} />
      <Screen topInset={false}>
        <Skeleton lines={4} media={false} />
      </Screen>
    </>
  );
}

import { staffGiftSchema, type StaffGift } from '@nano/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../../auth/AuthProvider';
import { newIdempotencyKey } from '../../../booking/visits';
import { Banner, Button, Dialog, GiftCard, ListGroup, ListRow, Skeleton, Switch, Text, TextField, useToast } from '../../../components';
import { t } from '../../../i18n';
import { clinicDate, clinicDayTimeShort, money } from '../../../i18n/format';
import { useSettings } from '../../../settings/useSettings';
import { useStaffQuery, problemText } from '../../../staff/api';
import { StaffScreen } from '../../../staff/StaffScreen';

type Action = 'resend' | 'recipient' | 'void';

/**
 * `/staff/gift-cards/[id]` — STF-18 (found, sent, voided): the GiftCard face (or the voided Banner), who bought it and when, then actions as
 * rows with what each one does — resend (new code), change recipient before it's claimed, void (Owner). Opened from
 * Value lookup, so Back goes there (N-SEL-7, NG-ST-24 a).
 */
export default function GiftCardActions() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const zone = useSettings().data?.data.clinic.timezone ?? 'America/Vancouver';
  const toast = useToast();
  const queryClient = useQueryClient();
  const { session, me } = useAuth();
  const gift = useStaffQuery(['gift', id], `/v1/staff/gifts/${id}`, staffGiftSchema, !!id);
  const [open, setOpen] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [refund, setRefund] = useState(true);
  const [key, setKey] = useState(newIdempotencyKey);
  const g = gift.data;
  const canVoid = !!me?.permissions.includes('giftcard.void');
  const canRefund = !!me?.permissions.includes('payments.refund');

  async function run(action: Action) {
    setBusy(true);
    try {
      const body = action === 'recipient' ? { idempotencyKey: key, recipientName: name, recipientPhone: phone } : action === 'void' ? { idempotencyKey: key, reason, refund: refund && canRefund } : { idempotencyKey: key };
      const next: StaffGift = staffGiftSchema.parse((await session.authed(`/v1/staff/gifts/${id}/${action}`, { method: 'POST', body })).body);
      queryClient.setQueryData(['staff', 'gift', id], next);
      queryClient.invalidateQueries({ queryKey: ['staff', 'gifts'] });
      // Per-action outcome, truthfully: a resend is a text only (WAL-09 deviation).
      const who = next.recipientName ?? t('gift.theRecipient');
      toast({ tone: 'success', message: action === 'void' ? t('gift.voidedToast') : t('gift.sentAgain', { name: who }) });
      setOpen(null);
      setKey(newIdempotencyKey());
    } catch (e) {
      toast({ tone: 'danger', message: problemText(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <StaffScreen title={t('gift.card')} back={{ to: '/staff/lookup', label: t('lookup.title') }}>
      {g ? (
        <>
          {/* R5-STF-6: STF-18 voided hides the face and shows only the danger Banner; the recipient is on the face. */}
          {g.voided ? (
            <Banner tone="danger" title={t('gift.voidedTitle')}>
              {[
                g.voidedAt ? t(g.voidedBy ? 'gift.voidedOnBy' : 'gift.voidedOn', { date: clinicDate(g.voidedAt, zone), name: g.voidedBy ?? '' }) : null,
                g.refundedCents ? t('gift.refundedToBuyer', { amount: money(g.refundedCents / 100) }) : null,
                t('gift.codeStops', { code: g.reference }),
              ]
                .filter(Boolean)
                .join(' ')}
            </Banner>
          ) : (
            <GiftCard
              amount={g.originalCents / 100}
              balance={g.remainingCents / 100}
              recipient={g.recipientName}
              status={g.claimed ? 'claimed' : g.delivery === 'sent' ? 'sent' : g.delivery === 'scheduled' ? 'scheduled' : undefined}
              code={g.reference}
              design={g.design ?? undefined}
            />
          )}
          <View>
            <Text variant="caption" tone="inkMuted">
              {[
                g.buyerName ? (g.boughtAt ? t('gift.boughtBy', { name: g.buyerName, date: clinicDate(g.boughtAt, zone) }) : t('gift.boughtByName', { name: g.buyerName })) : null,
                g.sentAt ? t('gift.sentOn', { when: clinicDayTimeShort(g.sentAt, zone) }) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            <Text variant="caption" tone="inkMuted">
              {g.claimed ? t('gift.claimed') : t('gift.notClaimed')}
            </Text>
          </View>
          {g.delivery === 'failed' && !g.voided ? <Banner tone="warning" title={t('gift.delivery.failed')} /> : null}
          {!g.voided ? (
            <ListGroup header={t('gift.actions')}>
              {/* STF-18 order; "Resend to recipient, same code" can't exist (codes are stored only as hashes), so Reissue sends the new code. */}
              {!g.claimed ? <ListRow icon="pencil-simple" title={t('gift.changeRecipient')} subtitle={t('gift.beforeClaimed')} onPress={() => setOpen('recipient')} /> : null}
              {!g.claimed ? <ListRow icon="arrow-clockwise" title={t('gift.resend')} subtitle={t('gift.resendCaption')} onPress={() => setOpen('resend')} /> : null}
              {canVoid ? <ListRow icon="prohibit" title={t('gift.voidCard')} subtitle={t('gift.voidCaption')} destructive onPress={() => setOpen('void')} /> : null}
            </ListGroup>
          ) : null}
        </>
      ) : gift.isError ? (
        <Banner tone="danger" title={t('error.title')} action={<Button variant="secondary" size="sm" onPress={() => gift.refetch()}>{t('error.retry')}</Button>}>
          {t('error.body')}
        </Banner>
      ) : (
        <Skeleton lines={5} media={false} />
      )}

      <Dialog visible={open === 'resend'} title={t('gift.resend')} confirmLabel={t('gift.resend')} cancelLabel={t('common.cancel')} loading={busy} onConfirm={() => run('resend')} onCancel={() => setOpen(null)}>
        <Text variant="body" tone="inkMuted">
          {t('gift.resendBody')}
        </Text>
      </Dialog>
      <Dialog
        visible={open === 'recipient'}
        title={t('gift.changeRecipient')}
        confirmLabel={t('stf.save')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onConfirm={() => (name.trim() && phone.trim() ? run('recipient') : undefined)}
        onCancel={() => setOpen(null)}
      >
        <TextField label={t('gift.newName')} value={name} onChangeText={setName} maxLength={60} />
        <TextField label={t('gift.newPhone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" textContentType="telephoneNumber" />
        <Text variant="caption" tone="inkMuted">
          {t('gift.resendBody')}
        </Text>
      </Dialog>
      <Dialog
        visible={open === 'void'}
        title={t('gift.voidTitle')}
        confirmLabel={t('gift.void')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={busy}
        onConfirm={() => (reason.trim().length >= 3 ? run('void') : undefined)}
        onCancel={() => setOpen(null)}
      >
        <Text variant="body" tone="inkMuted">
          {t('gift.voidBody')}
        </Text>
        <TextField label={t('gift.reason')} value={reason} onChangeText={setReason} maxLength={200} />
        {g && g.refundableCents > 0 && canRefund ? <Switch label={t('gift.voidRefund', { amount: money(g.refundableCents / 100) })} value={refund} onValueChange={setRefund} /> : null}
      </Dialog>
    </StaffScreen>
  );
}



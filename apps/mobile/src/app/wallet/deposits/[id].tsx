import type { DepositInstrument, WalletDeposits } from "@nano/contracts";
import { space } from "@nano/design-tokens";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SignInGate } from "../../../auth/SignInGate";
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Screen,
  Skeleton,
  Text,
  type IconName,
  type Tone,
} from "../../../components";
import { t } from "../../../i18n";
import {
  clinicDay,
  clinicDayTimeShort,
  moneyExact,
  receiptRef,
} from "../../../i18n/format";
import { depositTitle } from "../../../payments/InstrumentView";
import { useDeposits } from "../../../payments/queries";
import { useSettings } from "../../../settings/useSettings";
import { useTheme } from "../../../theme/ThemeProvider";

type Status = DepositInstrument["status"] | "pending";
type Plan = NonNullable<DepositInstrument["plan"]>;
/** WAL-14 titles (TopBar and card overline): deposit, "Paid in full", "Paying over time" (PAYMENT-RULES §7). */
const titleOf = depositTitle;
const BADGE: Record<Status, { tone: Tone; icon: IconName }> = {
  unused: { tone: "primary", icon: "wallet" },
  // NF-27: `clock` as on WAL-14 c04 (WAL-01 / WAL-06 rows keep the hourglass).
  pending: { tone: "warning", icon: "clock" },
  applied: { tone: "success", icon: "check" },
  // D-QA-55: Refunded is neutral everywhere.
  refunded: { tone: "neutral", icon: "arrow-clockwise" },
};

/**
 * `/wallet/deposits/[id]` — WAL-14 "Booking deposit" (NANO-16; status unused / pending / applied / refunded). `id` is
 * the deposit instrument, or the e-Transfer code while it waits for the clinic (WAL-01 pending row). Status comes from
 * the server's ledger (PREPAY 07). Customers don't refund themselves: "Ask for a refund" opens SUP-03 with the deposit.
 */
export default function DepositScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t("dep.title") }} />
      <SignInGate>
        <Detail id={id} />
      </SignInGate>
    </>
  );
}

function Detail({ id }: { id: string | undefined }) {
  const deposits = useDeposits();
  if (!deposits.data) {
    return (
      <Screen topInset={false}>
        {deposits.isError ? (
          <Banner
            tone="danger"
            title={t("error.title")}
            action={
              <Button
                variant="secondary"
                size="sm"
                onPress={() => deposits.refetch()}
              >
                {t("error.retry")}
              </Button>
            }
          >
            {t("error.body")}
          </Banner>
        ) : (
          <Skeleton lines={5} media={false} />
        )}
      </Screen>
    );
  }
  const d = deposits.data.deposits.find((x) => x.id === id);
  const p =
    deposits.data.pending?.reference === id ? deposits.data.pending : null;
  if (!d && !p) {
    return (
      <Screen topInset={false}>
        <EmptyState icon="wallet" title={t("dep.gone")} />
      </Screen>
    );
  }
  return d ? <Paid d={d} /> : <Pending p={p!} />;
}

function Pending({ p }: { p: NonNullable<WalletDeposits["pending"]> }) {
  const router = useRouter();
  const settings = useSettings().data?.data;
  const zone = settings?.clinic.timezone ?? "America/Vancouver";
  // Gate `none`: Fresha is open while the clinic checks; gate `confirm`: it opens when the payment is confirmed.
  const canBook = settings?.settings.prepay?.etransfer.gate === "none";
  return (
    <>
      <Stack.Screen options={{ title: titleOf(p.plan) }} />
      <Screen
        topInset={false}
        footer={
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => router.push("/pay/etransfer")}
          >
            {t("dep.etDetails")}
          </Button>
        }
      >
        <DepositCard
          status="pending"
          plan={p.plan}
          amountCAD={p.amountCAD}
          rows={[
            [t("dep.treatment"), p.serviceLabel],
            [t("dep.paidWith"), t("pay.method.etransfer")],
            [
              t("dep.sentOn"),
              p.sentAt ? clinicDayTimeShort(p.sentAt, zone) : null,
            ],
            [t("dep.reference"), p.reference],
          ]}
        />
        <Banner tone="info" title={t("dep.pending.title")}>
          {t(canBook ? "dep.pending.body" : "dep.pending.bodyWait")}
        </Banner>
      </Screen>
    </>
  );
}

function Paid({ d }: { d: DepositInstrument }) {
  const router = useRouter();
  const zone = useSettings().data?.data.clinic.timezone ?? "America/Vancouver";
  const method = d.methodLabel ?? d.method;
  const receipt = d.orderId ? (
    <Button
      variant="tertiary"
      icon="receipt"
      fullWidth
      onPress={() =>
        router.push({
          pathname: "/pay/receipt/[id]",
          params: { id: d.orderId! },
        })
      }
    >
      {t("dep.receipt")}
    </Button>
  ) : null;
  const footer =
    d.status === "unused" ? (
      <>
        <Button
          size="lg"
          iconAfter="arrow-square-out"
          fullWidth
          onPress={() => router.push("/book/fresha")}
        >
          {t("dep.book")}
        </Button>
        {/* SUP-03 with the deposit's reference: the clinic refunds it (D-QA-53); customers never self-refund. */}
        <Button
          variant="tertiary"
          fullWidth
          onPress={() =>
            router.push({
              pathname: "/support/contact",
              params: {
                reference: d.reference.replace(/^#/, ""),
                // NF-47: the topic follows the plan.
                topic:
                  d.plan === "full"
                    ? t("dep.refundTopic.full")
                    : d.plan === "financed"
                      ? t("dep.refundTopic.financed", { method })
                      : t("dep.refundTopic"),
              },
            })
          }
        >
          {t("dep.askRefund")}
        </Button>
        {receipt}
      </>
    ) : (
      (receipt ?? undefined)
    );
  const plan = d.plan ?? "deposit";
  return (
    <>
      <Stack.Screen options={{ title: titleOf(plan) }} />
      <Screen topInset={false} footer={footer}>
        <DepositCard
          status={d.status}
          plan={plan}
          method={method}
          amountCAD={d.amountCAD}
          rows={[
            [t("dep.treatment"), d.serviceLabel],
            [t("dep.paidWith"), method],
            [t("dep.paidOn"), clinicDayTimeShort(d.paidAt, zone)],
            [t("dep.reference"), receiptRef(d.reference)],
          ]}
        />
        {d.status === "unused" ? (
          <Text variant="caption" tone="inkMuted">
            {t("dep.saved")}
          </Text>
        ) : d.status === "applied" ? (
          <Banner
            tone="success"
            title={t("dep.applied.title", {
              date: d.appliedAt ? clinicDay(d.appliedAt, zone) : "",
            }).replace("  ", " ")}
          >
            {d.serviceLabel
              ? t(
                  plan === "deposit"
                    ? "dep.applied.body"
                    : "dep.applied.bodyPlan",
                  { treatment: d.serviceLabel },
                )
              : t("dep.applied.bodyNoTreatment")}
          </Banner>
        ) : d.method === "etransfer" ? (
          <Banner tone="info" title={t("dep.refunded.etTitle")}>
            {t("dep.refunded.etBody")}
          </Banner>
        ) : d.method === "credit" ? (
          <Banner tone="info" title={t("dep.refunded.creditTitle")}>
            {t("dep.refunded.creditBody")}
          </Banner>
        ) : (
          // "Refunded to Klarna · $1,382.24": what went back (a full refund includes the fee); the card keeps the value.
          <Banner
            tone="info"
            title={
              d.refundedCAD !== undefined
                ? t("dep.refunded.titleAmount", {
                    method,
                    amount: moneyExact(d.refundedCAD),
                  })
                : t("dep.refunded.title", { method })
            }
          >
            {plan === "financed"
              ? t("dep.refunded.bodyFinanced", { method })
              : t("dep.refunded.body")}
          </Banner>
        )}
      </Screen>
    </>
  );
}

/** WAL-14 card: overline + status badge, the big amount, label/value rows, then "How it's used". */
function DepositCard({
  status,
  plan,
  method,
  amountCAD,
  rows,
}: {
  status: Status;
  plan?: Plan;
  method?: string;
  amountCAD: number;
  rows: [string, string | null][];
}) {
  const { colors } = useTheme();
  const badge = BADGE[status];
  const divider = (
    <View style={[styles.divider, { backgroundColor: colors.line }]} />
  );
  return (
    <Card>
      <View style={styles.head}>
        <Text variant="overline" tone="inkMuted" style={styles.flex}>
          {titleOf(plan)}
        </Text>
        <Badge tone={badge.tone} icon={badge.icon}>
          {t(`dep.status.${status}`)}
        </Badge>
      </View>
      <Text variant="displayMd">{moneyExact(amountCAD)}</Text>
      {divider}
      {rows
        .filter((r): r is [string, string] => !!r[1])
        .map(([label, value]) => (
          <View
            key={label}
            style={styles.line}
            accessible
            accessibilityLabel={`${label}, ${value}`}
          >
            <Text variant="body" tone="inkMuted" style={styles.flex}>
              {label}
            </Text>
            <Text variant="body" style={styles.value}>
              {value}
            </Text>
          </View>
        ))}
      {divider}
      <Text variant="label">{t("dep.howTitle")}</Text>
      <Text variant="caption" tone="inkMuted">
        {plan === "full"
          ? t("dep.how.full")
          : plan === "financed"
            ? t("dep.how.financed", { method: method ?? "" })
            : t("dep.howBody")}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: space["2"] },
  line: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: space["3"],
    paddingVertical: space["1"],
  },
  divider: { height: 1, marginVertical: space["2"] },
  flex: { flex: 1 },
  value: { flexShrink: 1, textAlign: "right" },
});

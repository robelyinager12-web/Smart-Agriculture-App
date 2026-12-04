import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { ORDER_STATUSES } from "@/constants/market";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { unitLabel } from "@/i18n/helpers";
import { errorMessage } from "@/services/api";
import { fetchOrders, setOrderStatus } from "@/services/order";
import { confirmAction } from "@/utils/confirm";
import { money, qtyStr } from "@/utils/format";
import { fmtDate } from "@/utils/forms";

const BADGE: Record<string, { bg: string; fg: string }> = {
  PENDING: { bg: "#FFF3E0", fg: "#E65100" },
  ACCEPTED: { bg: colors.secondary, fg: colors.primary },
  COMPLETED: { bg: "#E8F5E9", fg: colors.primary },
  REJECTED: { bg: "#FDECEA", fg: colors.error },
  CANCELLED: { bg: "#ECEFF1", fg: colors.muted },
};

export default function OrdersScreen() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);

  const list = useQuery({ queryKey: ["orders", filter], queryFn: () => fetchOrders(filter || undefined), enabled: status === "signedIn" });

  const change = useMutation({
    mutationFn: ({ id, next }: { id: string; next: string }) => setOrderStatus(id, next),
    onSuccess: () => {
      setError(null);
      for (const key of ["orders", "products", "product", "stats", "notifications"]) qc.invalidateQueries({ queryKey: [key] });
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const act = (id: string, next: string, confirmTitle?: string) => {
    if (!confirmTitle) return change.mutate({ id, next });
    confirmAction(confirmTitle, t("orders.confirmBody"), t("common.yes"), t("common.cancel"), () => change.mutate({ id, next }));
  };

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching}>
      <ScreenHeader title={t("orders.title")} />
      <Chips
        options={[{ value: "", label: t("orders.all") }, ...ORDER_STATUSES.map((s) => ({ value: s, label: t(`orderStatus.${s}`) }))]}
        value={filter}
        onChange={setFilter}
      />
      <ErrorText message={error} />
      {list.isLoading && <Loader />}
      {list.error && <ErrorText message={errorMessage(list.error, t)} />}
      {list.isSuccess && list.data.items.length === 0 && <Text style={styles.empty}>{t("orders.empty")}</Text>}

      {list.data?.items.map((o) => {
        const asSeller = o.seller.id === user?.id;
        const asBuyer = o.buyer.id === user?.id;
        const other = asSeller ? o.buyer : o.seller;
        const badge = BADGE[o.status] ?? BADGE.PENDING;
        return (
          <View key={o.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.date}>{fmtDate(o.createdAt)}</Text>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.fg }]}>{t(`orderStatus.${o.status}`)}</Text>
              </View>
            </View>

            {o.items.map((i) => (
              <Text key={i.id} style={styles.item}>
                {qtyStr(i.quantity)} {unitLabel(t, i.product.unit)} × {i.product.name} — {money(Number(i.quantity) * Number(i.unitPrice))}
              </Text>
            ))}
            <Text style={styles.total}>{t("market.total")}: {money(o.totalAmount)}</Text>

            <Text style={styles.meta}>{asSeller ? t("orders.buyer") : t("orders.seller")}: {other.fullName}</Text>
            {!!o.deliveryAddress && <Text style={styles.meta}>{t("orders.address")}: {o.deliveryAddress}</Text>}
            {!!o.note && <Text style={styles.meta}>{o.note}</Text>}
            {!!other.phone && (asSeller || o.status !== "CANCELLED") && (
              <Button title={`${t("market.call")} ${other.phone}`} variant="link" onPress={() => Linking.openURL(`tel:${other.phone}`)} />
            )}

            {asSeller && o.status === "PENDING" && (
              <View style={styles.actions}>
                <View style={{ flex: 1 }}><Button title={t("orders.accept")} loading={change.isPending} onPress={() => act(o.id, "ACCEPTED")} /></View>
                <View style={{ flex: 1 }}><Button title={t("orders.reject")} variant="outline" onPress={() => act(o.id, "REJECTED", t("orders.confirmReject"))} /></View>
              </View>
            )}
            {asSeller && o.status === "ACCEPTED" && (
              <Button title={t("orders.complete")} loading={change.isPending} onPress={() => act(o.id, "COMPLETED")} />
            )}
            {asBuyer && o.status === "PENDING" && (
              <Button title={t("orders.cancel")} variant="outline" onPress={() => act(o.id, "CANCELLED", t("orders.confirmCancel"))} />
            )}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, fontSize: 15, marginTop: 12 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  date: { fontSize: 13, color: colors.muted },
  badge: { borderRadius: 14, paddingVertical: 4, paddingHorizontal: 10 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  item: { fontSize: 14, color: colors.text, marginBottom: 2 },
  total: { fontSize: 16, fontWeight: "700", color: colors.text, marginVertical: 6 },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 10 },
});

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { unitLabel } from "@/i18n/helpers";
import { errorMessage } from "@/services/api";
import { fetchCompare, fetchHistory, fetchPrices } from "@/services/price";
import { amount } from "@/utils/format";
import { fmtDate } from "@/utils/forms";
import type { PriceRow } from "@/types";

function PriceCard({ p, onPress, selected }: { p: PriceRow; onPress?: () => void; selected?: boolean }) {
  const { t } = useI18n();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined}
      style={[styles.card, selected && { borderColor: colors.primary, borderWidth: 2 }]}>
      <View style={styles.row}>
        <Text style={styles.name} numberOfLines={1}>{p.commodity}</Text>
        <Text style={styles.price}>{amount(p.price)} {p.currency}</Text>
      </View>
      <Text style={styles.meta}>{p.market}{p.region ? ` · ${p.region}` : ""} · {t("prices.per")} {unitLabel(t, p.unit)}</Text>
      <View style={styles.row}>
        <Text style={styles.meta}>{t("prices.updated")}: {fmtDate(p.priceDate)}</Text>
        {p.isStale && <View style={styles.stale}><Text style={styles.staleText}>{t("prices.outdated")}</Text></View>}
      </View>
      <Text style={styles.meta} numberOfLines={1}>{t("prices.source")}: {p.source}</Text>
    </Pressable>
  );
}

export default function MarketPricesScreen() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [compareFor, setCompareFor] = useState("");
  const [selected, setSelected] = useState<PriceRow | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 400);
    return () => clearTimeout(id);
  }, [text]);

  const signedIn = status === "signedIn";
  const list = useInfiniteQuery({
    queryKey: ["prices", q],
    queryFn: ({ pageParam }) => fetchPrices(q || undefined, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: signedIn,
  });
  const compare = useQuery({ queryKey: ["prices", "compare", compareFor], queryFn: () => fetchCompare(compareFor), enabled: signedIn && !!compareFor });
  const history = useQuery({
    queryKey: ["prices", "history", selected?.commodity, selected?.market],
    queryFn: () => fetchHistory(selected!.commodity, selected!.market),
    enabled: signedIn && !!selected,
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const points = (history.data?.points ?? []).slice(-12);
  const max = Math.max(1, ...points.map((p) => Number(p.price)));

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      <ScreenHeader title={t("prices.title")} />
      {user?.role === "ADMIN" && (
        <>
          <Button title={`+ ${t("prices.add")}`} variant="outline" onPress={() => router.push(href("/add-price"))} />
          <View style={{ height: 12 }} />
        </>
      )}
      <Input label={t("prices.search")} value={text} onChangeText={setText} autoCapitalize="none" returnKeyType="search" />
      {!!q && <Button title={`${t("prices.compare")}: ${q}`} variant="outline" onPress={() => setCompareFor(q)} />}

      {list.isLoading && <Loader />}
      {list.error && <ErrorText message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && <Text style={styles.empty}>{q ? t("prices.notFound") : t("prices.empty")}</Text>}

      {!!compareFor && (
        <View style={{ marginTop: 14 }}>
          <Text style={styles.section}>{t("prices.compareTitle")} {compareFor}</Text>
          {compare.isLoading && <Loader />}
          {compare.error && <ErrorText message={errorMessage(compare.error, t)} />}
          {compare.data?.markets.length === 0 && <Text style={styles.empty}>{t("prices.notFound")}</Text>}
          {compare.data?.markets.map((m) => <PriceCard key={m.id} p={m} />)}
        </View>
      )}

      {items.length > 0 && <Text style={styles.hint}>{t("prices.tapRow")}</Text>}
      {items.map((p) => (
        <PriceCard key={p.id} p={p} selected={selected?.id === p.id} onPress={() => setSelected(selected?.id === p.id ? null : p)} />
      ))}
      {list.hasNextPage && <Button title={t("market.loadMore")} variant="outline" loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} />}

      {!!selected && (
        <View style={{ marginTop: 14 }}>
          <Text style={styles.section}>{t("prices.history")}: {selected.commodity} · {selected.market}</Text>
          {history.isLoading && <Loader />}
          {history.isSuccess && points.length < 2 && <Text style={styles.empty}>{t("prices.noHistory")}</Text>}
          {points.length >= 2 && points.map((p) => (
            <View key={p.id} style={styles.hrow}>
              <Text style={styles.hdate}>{fmtDate(p.priceDate)}</Text>
              <View style={styles.hbarWrap}><View style={[styles.hbar, { width: `${Math.max(4, (Number(p.price) / max) * 100)}%` }]} /></View>
              <Text style={styles.hval}>{amount(p.price)}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.disclaimer}>{t("prices.disclaimer")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, fontSize: 15, marginVertical: 12 },
  hint: { fontSize: 12, color: colors.muted, marginVertical: 8 },
  section: { fontSize: 17, fontWeight: "700", color: colors.text, marginBottom: 10 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 10, borderWidth: 2, borderColor: "transparent" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.text },
  price: { fontSize: 16, fontWeight: "700", color: colors.primary },
  meta: { fontSize: 13, color: colors.muted, marginTop: 3 },
  stale: { backgroundColor: "#FFF3E0", borderRadius: 10, paddingVertical: 2, paddingHorizontal: 8 },
  staleText: { color: "#E65100", fontSize: 11, fontWeight: "700" },
  hrow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  hdate: { width: 84, fontSize: 12, color: colors.muted },
  hbarWrap: { flex: 1, height: 12, backgroundColor: colors.border, borderRadius: 6, overflow: "hidden" },
  hbar: { height: 12, backgroundColor: colors.primary },
  hval: { width: 70, textAlign: "right", fontSize: 12, fontWeight: "600", color: colors.text },
  disclaimer: { fontSize: 12, color: colors.muted, marginTop: 20 },
});

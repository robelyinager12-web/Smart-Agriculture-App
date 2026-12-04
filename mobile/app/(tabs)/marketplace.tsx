import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ProductCard } from "@/components/cards/ProductCard";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { categoryName } from "@/i18n/helpers";
import { errorMessage } from "@/services/api";
import { fetchCategories, fetchProducts } from "@/services/product";

export default function Marketplace() {
  const { t, lang } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const signedIn = status === "signedIn";
  const isFarmer = user?.role === "FARMER";

  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [mine, setMine] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 400);
    return () => clearTimeout(id);
  }, [text]);

  const cats = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: 3_600_000, enabled: signedIn });

  const list = useInfiniteQuery({
    queryKey: ["products", { q, categoryId, mine }],
    queryFn: ({ pageParam }) =>
      fetchProducts({ page: pageParam, limit: 10, q: q || undefined, categoryId, ...(mine ? { mine: "true" } : {}) }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: signedIn,
  });

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      <View style={styles.head}>
        <Text style={styles.title}>{t("market.title")}</Text>
        <Pressable onPress={() => router.push(href("/orders"))} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.link}>{t("market.orders")}</Text>
        </Pressable>
      </View>

      {isFarmer && (
        <>
          <Chips
            options={[{ value: "all", label: t("market.browse") }, { value: "mine", label: t("market.mine") }]}
            value={mine ? "mine" : "all"}
            onChange={(v) => setMine(v === "mine")}
          />
          <Button title={`+ ${t("market.addProduct")}`} variant="outline" onPress={() => router.push(href("/add-product"))} />
          <View style={{ height: 12 }} />
        </>
      )}

      <Input label={t("market.search")} value={text} onChangeText={setText} autoCapitalize="none" returnKeyType="search" />
      <Chips
        options={[{ value: "", label: t("market.all") }, ...(cats.data ?? []).map((c) => ({ value: c.id, label: categoryName(lang, c) }))]}
        value={categoryId ?? ""}
        onChange={(v) => setCategoryId(v || undefined)}
      />

      {list.isLoading && <Loader />}
      {list.error && <ErrorText message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && <Text style={styles.empty}>{t("market.noProducts")}</Text>}

      {items.map((p) => (
        <ProductCard key={p.id} product={p} onPress={() => router.push(href(`/product/${p.id}`))} />
      ))}

      {list.hasNextPage && (
        <Button title={t("market.loadMore")} variant="outline" loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginVertical: 12 },
  title: { fontSize: 26, fontWeight: "700", color: colors.primary },
  link: { color: colors.primary, fontWeight: "700", fontSize: 15 },
  empty: { color: colors.muted, fontSize: 15, marginVertical: 12 },
});

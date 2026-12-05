import { useInfiniteQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchResources } from "@/services/resource";

export const RESOURCE_TYPES = ["ARTICLE", "TUTORIAL", "GUIDE", "VIDEO", "PEST_DISEASE"] as const;

export default function ResourcesScreen() {
  const { t, lang } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setQ(text.trim()), 400);
    return () => clearTimeout(id);
  }, [text]);

  const list = useInfiniteQuery({
    queryKey: ["resources", { q, type }],
    queryFn: ({ pageParam }) => fetchResources({ page: pageParam, limit: 10, q: q || undefined, type: type || undefined }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: status === "signedIn",
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const canPublish = user?.role === "EXPERT" || user?.role === "ADMIN";

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      <ScreenHeader title={t("learn.title")} />
      {canPublish && (
        <>
          <Button title={`+ ${t("learn.add")}`} variant="outline" onPress={() => router.push(href("/add-resource"))} />
          <View style={{ height: 12 }} />
        </>
      )}
      <Input label={t("learn.search")} value={text} onChangeText={setText} autoCapitalize="none" returnKeyType="search" />
      <Chips
        options={[{ value: "", label: t("learn.all") }, ...RESOURCE_TYPES.map((x) => ({ value: x, label: t(`resourceType.${x}`) }))]}
        value={type}
        onChange={setType}
      />

      {list.isLoading && <Loader />}
      {list.error && <ErrorText message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && <Text style={styles.empty}>{t("learn.empty")}</Text>}

      {items.map((r) => (
        <Pressable key={r.id} accessibilityRole="button" onPress={() => router.push(href(`/resource/${r.id}`))} style={styles.card}>
          <View style={styles.badge}><Text style={styles.badgeText}>{t(`resourceType.${r.type}`)}</Text></View>
          <Text style={styles.title}>{lang === "am" && r.titleAm ? r.titleAm : r.titleEn}</Text>
          {!!r.category && <Text style={styles.meta}>{r.category}</Text>}
        </Pressable>
      ))}

      {list.hasNextPage && <Button title={t("market.loadMore")} variant="outline" loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, fontSize: 15, marginVertical: 12 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 10 },
  badge: { alignSelf: "flex-start", backgroundColor: colors.secondary, borderRadius: 12, paddingVertical: 3, paddingHorizontal: 10, marginBottom: 8 },
  badgeText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  title: { fontSize: 16, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 4 },
});

import { useInfiniteQuery } from "@tanstack/react-query";
import { Text, View } from "react-native";
import { DiseaseCard } from "@/components/cards/DiseaseCard";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchDiseaseHistory } from "@/services/disease";
import { fmtDate } from "@/utils/forms";

export default function DiseaseHistoryScreen() {
  return (
    <FarmerGate>
      <History />
    </FarmerGate>
  );
}

function History() {
  const { t } = useI18n();
  const { user } = useAuth();

  const list = useInfiniteQuery({
    queryKey: ["disease-history", user?.id],
    queryFn: ({ pageParam }) => fetchDiseaseHistory(user!.id, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: !!user,
  });
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching && !list.isFetchingNextPage}>
      <ScreenHeader title={t("disease.historyTitle")} />
      {list.isLoading && <Loader />}
      {list.error && <ErrorText message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && <Text style={{ color: colors.muted, fontSize: 15 }}>{t("disease.noHistory")}</Text>}
      {items.map((r) => (
        <View key={r.id}>
          <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 4 }}>{fmtDate(r.createdAt)}</Text>
          <DiseaseCard r={r} />
        </View>
      ))}
      {list.hasNextPage && <Button title={t("market.loadMore")} variant="outline" loading={list.isFetchingNextPage} onPress={() => list.fetchNextPage()} />}
    </Screen>
  );
}

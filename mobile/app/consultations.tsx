import { useQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchConsultations } from "@/services/consultation";
import { fmtDate } from "@/utils/forms";

const BADGE: Record<string, { bg: string; fg: string }> = {
  OPEN: { bg: "#FFF3E0", fg: "#E65100" },
  ANSWERED: { bg: colors.secondary, fg: colors.primary },
  CLOSED: { bg: "#ECEFF1", fg: colors.muted },
};

export default function ConsultationsScreen() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const [filter, setFilter] = useState("");

  const allowed = user?.role === "FARMER" || user?.role === "EXPERT" || user?.role === "ADMIN";
  const list = useQuery({
    queryKey: ["consultations", filter],
    queryFn: () => fetchConsultations(filter || undefined),
    enabled: status === "signedIn" && allowed,
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;
  const isFarmer = user?.role === "FARMER";

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching}>
      <ScreenHeader title={t("consult.title")} />
      {!allowed && <Text style={styles.empty}>{t("consult.notAvailable")}</Text>}

      {allowed && (
        <>
          {isFarmer && <Button title={`+ ${t("consult.ask")}`} onPress={() => router.push(href("/new-consultation"))} />}
          <View style={{ height: 12 }} />
          <Chips
            options={[{ value: "", label: t("consult.all") }, ...(["OPEN", "ANSWERED", "CLOSED"] as const).map((s) => ({ value: s, label: t(`consultStatus.${s}`) }))]}
            value={filter}
            onChange={setFilter}
          />
        </>
      )}

      {list.isLoading && <Loader />}
      {list.error && <ErrorText message={errorMessage(list.error, t)} />}
      {list.isSuccess && list.data.items.length === 0 && (
        <Text style={styles.empty}>{isFarmer ? t("consult.empty") : t("consult.emptyExpert")}</Text>
      )}

      {list.data?.items.map((c) => {
        const badge = BADGE[c.status];
        const who = isFarmer
          ? c.expert ? `${t("consult.answeredBy")}: ${c.expert.fullName}` : t("consult.waiting")
          : `${t("consult.farmer")}: ${c.farmer.fullName}`;
        return (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(href(`/consultation/${c.id}`))} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.subject} numberOfLines={2}>{c.subject}</Text>
              <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.badgeText, { color: badge.fg }]}>{t(`consultStatus.${c.status}`)}</Text>
              </View>
            </View>
            <Text style={styles.meta}>{who}</Text>
            <Text style={styles.meta}>
              {c.crop ? `${c.crop.name} · ` : ""}{c._count?.messages ?? 0} {t("consult.messages")} · {fmtDate(c.updatedAt)}
            </Text>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, fontSize: 15, marginTop: 12 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  subject: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.text },
  badge: { borderRadius: 14, paddingVertical: 4, paddingHorizontal: 10 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  meta: { fontSize: 13, color: colors.muted, marginTop: 4 },
});

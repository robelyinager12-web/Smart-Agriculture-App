import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchCrops } from "@/services/crop";
import { fetchFarms } from "@/services/farm";
import { fmtDate } from "@/utils/forms";

export default function MyFarmTab() {
  return (
    <FarmerGate>
      <MyFarm />
    </FarmerGate>
  );
}

function MyFarm() {
  const { t } = useI18n();
  const router = useRouter();
  const farms = useQuery({ queryKey: ["farms", "list"], queryFn: fetchFarms });
  const crops = useQuery({ queryKey: ["crops", "list"], queryFn: fetchCrops });

  const refresh = () => {
    farms.refetch();
    crops.refetch();
  };
  const err = farms.error ?? crops.error;
  const hasFarms = (farms.data?.items.length ?? 0) > 0;

  return (
    <Screen onRefresh={refresh} refreshing={farms.isRefetching || crops.isRefetching}>
      <Text style={styles.title}>{t("farm.title")}</Text>
      {(farms.isLoading || crops.isLoading) && <Loader />}
      {err && <ErrorText message={errorMessage(err, t)} />}

      <View style={styles.sectionRow}>
        <Text style={styles.section}>{t("farm.farms")}</Text>
        <Pressable onPress={() => router.push(href("/add-farm"))} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.link}>+ {t("farm.addFarm")}</Text>
        </Pressable>
      </View>
      {farms.data && !hasFarms && <Text style={styles.empty}>{t("farm.noFarms")}</Text>}
      {farms.data?.items.map((f) => (
        <Pressable key={f.id} style={styles.card} accessibilityRole="button"
          onPress={() => router.push(href(`/add-farm?id=${f.id}`))}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{f.name}</Text>
            <Text style={styles.meta}>
              {[f.region, f.woreda].filter(Boolean).join(" · ") || "—"}
              {f.sizeHectares ? ` · ${Number(f.sizeHectares)} ha` : ""}
            </Text>
            <Text style={styles.meta}>
              {f._count?.crops ?? 0} {t("farm.cropsCount")}
              {f.latitude != null ? " · 📍" : ""}
            </Text>
          </View>
          <Ionicons name="create-outline" size={22} color={colors.muted} />
        </Pressable>
      ))}

      <View style={styles.sectionRow}>
        <Text style={styles.section}>{t("farm.crops")}</Text>
        {hasFarms && (
          <Pressable onPress={() => router.push(href("/add-crop"))} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>+ {t("farm.addCrop")}</Text>
          </Pressable>
        )}
      </View>
      {farms.data && !hasFarms && <Text style={styles.empty}>{t("farm.needFarm")}</Text>}
      {hasFarms && crops.data?.items.length === 0 && <Text style={styles.empty}>{t("farm.noCrops")}</Text>}
      {crops.data?.items.map((c) => (
        <Pressable key={c.id} style={styles.card} accessibilityRole="button"
          onPress={() => router.push(href(`/crop/${c.id}`))}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{c.name}{c.variety ? ` (${c.variety})` : ""}</Text>
            <Text style={styles.meta}>{c.farm?.name}</Text>
            <Text style={styles.meta}>
              {t("crop.planted")}: {fmtDate(c.plantingDate)} · {t("crop.harvest")}: {fmtDate(c.expectedHarvestDate)}
            </Text>
          </View>
          <View style={styles.badge}><Text style={styles.badgeText}>{t(`stage.${c.stage}`)}</Text></View>
        </Pressable>
      ))}

      {!hasFarms && farms.isFetched && (
        <View style={{ marginTop: 16 }}>
          <Button title={t("farm.addFarm")} onPress={() => router.push(href("/add-farm"))} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 12 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 18, marginBottom: 10 },
  section: { fontSize: 18, fontWeight: "700", color: colors.text },
  link: { color: colors.primary, fontWeight: "700", fontSize: 15 },
  empty: { color: colors.muted, fontSize: 14, marginBottom: 8 },
  card: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  badge: { backgroundColor: colors.secondary, borderRadius: 14, paddingVertical: 5, paddingHorizontal: 10 },
  badgeText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
});

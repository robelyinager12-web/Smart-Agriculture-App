import { Image, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/constants/colors";
import { useI18n } from "@/i18n";
import { thumb } from "@/utils/format";
import type { DiseaseResult } from "@/types";

export function DiseaseCard({ r }: { r: DiseaseResult }) {
  const { t, lang } = useI18n();
  const pct = Math.round(r.confidence * 100);
  const warning = r.warning ? (lang === "am" ? r.warning.am : r.warning.en) : !r.isReliable ? t("disease.uncertainWarning") : null;

  return (
    <View style={styles.card}>
      <Image source={{ uri: thumb(r.imageUrl, 700) }} style={styles.img} accessibilityIgnoresInvertColors />
      <View style={styles.row}>
        <Text style={styles.name}>{r.predictedDisease}</Text>
        <View style={[styles.badge, { backgroundColor: r.isReliable ? colors.secondary : "#FFF3E0" }]}>
          <Text style={[styles.badgeText, { color: r.isReliable ? colors.primary : "#E65100" }]}>
            {r.isReliable ? t("disease.reliable") : t("disease.uncertain")}
          </Text>
        </View>
      </View>
      <Text style={styles.conf}>{t("disease.confidence")}: {pct}%</Text>
      <View style={styles.bar}><View style={[styles.fill, { width: `${pct}%` }]} /></View>

      {!!warning && (
        <View style={styles.warn} accessibilityRole="alert">
          <Text style={styles.warnText}>⚠️ {warning}</Text>
        </View>
      )}

      {!!r.alternatives?.length && (
        <>
          <Text style={styles.section}>{t("disease.others")}</Text>
          {r.alternatives.map((a) => (
            <Text key={a.label} style={styles.alt}>{a.label} — {Math.round(a.confidence * 100)}%</Text>
          ))}
        </>
      )}

      {!!r.treatment && (
        <>
          <Text style={styles.section}>{t("disease.treatment")}</Text>
          <Text style={styles.body}>{r.treatment}</Text>
        </>
      )}
      <Text style={styles.disclaimer}>{t("disease.notDiagnosis")} {t("ai.disclaimer")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 14 },
  img: { width: "100%", height: 200, borderRadius: radius.md, backgroundColor: colors.border, marginBottom: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  name: { flex: 1, fontSize: 18, fontWeight: "700", color: colors.text },
  badge: { borderRadius: 14, paddingVertical: 4, paddingHorizontal: 10 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  conf: { fontSize: 14, color: colors.muted, marginTop: 8 },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: 6, overflow: "hidden" },
  fill: { height: 8, backgroundColor: colors.primary },
  warn: { backgroundColor: "#FFF3E0", borderRadius: radius.md, padding: 10, marginTop: 12 },
  warnText: { color: "#7A3E00", fontSize: 14 },
  section: { fontSize: 15, fontWeight: "700", color: colors.text, marginTop: 14, marginBottom: 6 },
  alt: { fontSize: 14, color: colors.muted, marginBottom: 2 },
  body: { fontSize: 14, color: colors.text, lineHeight: 21 },
  disclaimer: { fontSize: 12, color: colors.muted, marginTop: 14 },
});

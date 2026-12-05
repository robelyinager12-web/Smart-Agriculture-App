import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchCrops } from "@/services/crop";
import { recommendFertilizer } from "@/services/fertilizer";
import type { FertilizerResult } from "@/types";

export default function FertilizerScreen() {
  return (
    <FarmerGate>
      <Fertilizer />
    </FarmerGate>
  );
}

const sentences = (s: string) => s.split(". ").filter(Boolean).map((x) => (x.endsWith(".") ? x : `${x}.`));

function Fertilizer() {
  const { t } = useI18n();
  const router = useRouter();
  const crops = useQuery({ queryKey: ["crops", "list"], queryFn: fetchCrops });
  const [cropId, setCropId] = useState<string | undefined>();
  const [result, setResult] = useState<FertilizerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const items = crops.data?.items ?? [];
  const chosen = cropId ?? (items.length === 1 ? items[0].id : undefined);

  const go = async () => {
    if (!chosen) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await recommendFertilizer(chosen));
    } catch (e) {
      setError(errorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader title={t("fert.title")} />
      {crops.isLoading && <Loader />}
      {crops.isSuccess && items.length === 0 && (
        <>
          <Text style={styles.body}>{t("fert.noCrops")}</Text>
          <Button title={t("farm.addCrop")} onPress={() => router.push(href("/add-crop"))} />
        </>
      )}
      <ErrorText message={error} />

      {items.length > 0 && (
        <>
          <Text style={styles.label}>{t("fert.chooseCrop")}</Text>
          <Chips options={items.map((c) => ({ value: c.id, label: `${c.name} · ${t(`stage.${c.stage}`)}` }))} value={chosen}
            onChange={(v) => { setCropId(v); setResult(null); }} />
          <Button title={t("fert.get")} onPress={go} loading={loading} disabled={!chosen} />
        </>
      )}

      {result && (
        <View style={{ marginTop: 18 }}>
          <View style={styles.card}>
            <Text style={styles.h}>{t("fert.type")}</Text>
            <Text style={styles.body}>{result.fertilizerType}</Text>
            <Text style={styles.h}>{t("fert.guidance")}</Text>
            <Text style={styles.body}>{result.guidance}</Text>
            <Text style={styles.h}>{t("fert.rate")}</Text>
            <Text style={styles.body}>{result.applicationRate}</Text>
          </View>
          {result.soilNotes.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.h}>{t("fert.soil")}</Text>
              {result.soilNotes.map((n) => <Text key={n} style={styles.body}>• {n}</Text>)}
            </View>
          )}
          <View style={[styles.card, { backgroundColor: "#FFF3E0" }]}>
            <Text style={styles.h}>⚠️ {t("fert.safety")}</Text>
            {sentences(result.safetyNotes).map((n) => <Text key={n} style={styles.body}>• {n}</Text>)}
          </View>
          <Text style={styles.note}>{result.disclaimer}</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
  h: { fontSize: 15, fontWeight: "700", color: colors.primary, marginTop: 6, marginBottom: 4 },
  body: { fontSize: 14, color: colors.text, lineHeight: 21, marginBottom: 4 },
  note: { fontSize: 12, color: colors.muted },
});

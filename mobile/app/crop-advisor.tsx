import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { useI18n } from "@/i18n";
import { adviseCrops } from "@/services/ai";
import { errorMessage } from "@/services/api";
import { fetchFarms } from "@/services/farm";
import { num } from "@/utils/forms";
import type { CropAdvice } from "@/types";

export default function CropAdvisorScreen() {
  return (
    <FarmerGate>
      <Advisor />
    </FarmerGate>
  );
}

function Advisor() {
  const { t, lang } = useI18n();
  const farms = useQuery({ queryKey: ["farms", "list"], queryFn: fetchFarms });
  const [farmId, setFarmId] = useState("");
  const [temp, setTemp] = useState("");
  const [rain, setRain] = useState("");
  const [ph, setPh] = useState("");
  const [elev, setElev] = useState("");
  const [result, setResult] = useState<CropAdvice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const go = async () => {
    const vals = { temperatureC: num(temp), annualRainfallMm: num(rain), soilPh: num(ph), elevationM: num(elev) };
    const given = Object.values(vals).filter((v) => v !== undefined);
    if (given.some((v) => Number.isNaN(v as number))) return setError(t("validation.number"));
    // A chosen farm can supply the pH, so it counts as one value.
    if (given.length + (farmId && vals.soilPh === undefined ? 1 : 0) < 2) return setError(t("advisor.needTwo"));
    setLoading(true);
    setError(null);
    try {
      setResult(await adviseCrops({ ...vals, farmId: farmId || undefined }));
    } catch (e) {
      setError(errorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  const farmItems = farms.data?.items ?? [];

  return (
    <Screen>
      <ScreenHeader title={t("advisor.title")} />
      <Text style={styles.intro}>{t("advisor.intro")}</Text>
      <ErrorText message={error} />

      <Input label={t("advisor.temp")} value={temp} onChangeText={setTemp} keyboardType="decimal-pad" />
      <Input label={t("advisor.rain")} value={rain} onChangeText={setRain} keyboardType="decimal-pad" />
      <Input label={t("advisor.ph")} value={ph} onChangeText={setPh} keyboardType="decimal-pad" />
      <Input label={t("advisor.elev")} value={elev} onChangeText={setElev} keyboardType="decimal-pad" />

      {farmItems.length > 0 && (
        <>
          <Text style={styles.label}>{t("advisor.farm")}</Text>
          <Chips options={[{ value: "", label: "—" }, ...farmItems.map((f) => ({ value: f.id, label: f.name }))]} value={farmId} onChange={setFarmId} />
        </>
      )}

      <Button title={t("advisor.go")} onPress={go} loading={loading} />

      {result && (
        <View style={{ marginTop: 18 }}>
          {result.recommendations.map((r) => (
            <View key={r.crop} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{lang === "am" ? r.crop_am : r.crop}</Text>
                <Text style={styles.pct}>{r.fit_percent}% {t("advisor.fit")}</Text>
              </View>
              <View style={styles.bar}><View style={[styles.fill, { width: `${r.fit_percent}%` }]} /></View>
              {r.reasons.map((x) => <Text key={x} style={styles.reason}>• {x}</Text>)}
            </View>
          ))}
          <Text style={styles.note}>{t("advisor.estimate")}</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, color: colors.muted, marginBottom: 12 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 17, fontWeight: "700", color: colors.text },
  pct: { fontSize: 14, fontWeight: "700", color: colors.primary },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.border, marginVertical: 8, overflow: "hidden" },
  fill: { height: 8, backgroundColor: colors.primary },
  reason: { fontSize: 13, color: colors.muted, marginBottom: 2 },
  note: { fontSize: 12, color: colors.muted, marginTop: 4 },
});

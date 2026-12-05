import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { DiseaseCard } from "@/components/cards/DiseaseCard";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchCrops } from "@/services/crop";
import { detectDisease } from "@/services/disease";
import type { DiseaseResult } from "@/types";

export default function DiseaseDetectionScreen() {
  return (
    <FarmerGate>
      <DiseaseDetection />
    </FarmerGate>
  );
}

function DiseaseDetection() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const crops = useQuery({ queryKey: ["crops", "list"], queryFn: fetchCrops });

  const [photo, setPhoto] = useState<{ uri: string; mime?: string | null } | null>(null);
  const [cropId, setCropId] = useState<string>("");
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const take = async (camera: boolean) => {
    setError(null);
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return setError(t("disease.cameraDenied"));
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.7 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    setPhoto({ uri: res.assets[0].uri, mime: res.assets[0].mimeType });
    setResult(null);
  };

  const analyze = async () => {
    if (!photo || loading) return;
    setLoading(true);
    setError(null);
    try {
      const r = await detectDisease(photo.uri, photo.mime, cropId || undefined);
      setResult(r);
      qc.invalidateQueries({ queryKey: ["disease-history"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    } catch (e) {
      setError(errorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  const cropItems = crops.data?.items ?? [];

  return (
    <Screen>
      <ScreenHeader title={t("disease.title")} />
      <Text style={styles.tip}>{t("disease.tip")}</Text>
      <ErrorText message={error} />

      {photo && <Image source={{ uri: photo.uri }} style={styles.preview} accessibilityIgnoresInvertColors />}

      <View style={styles.row}>
        <View style={{ flex: 1 }}><Button title={t("disease.takePhoto")} onPress={() => take(true)} disabled={loading} /></View>
        <View style={{ flex: 1 }}><Button title={t("disease.chooseGallery")} variant="outline" onPress={() => take(false)} disabled={loading} /></View>
      </View>

      {cropItems.length > 0 && (
        <>
          <Text style={styles.label}>{t("disease.chooseCrop")}</Text>
          <Chips
            options={[{ value: "", label: "—" }, ...cropItems.map((c) => ({ value: c.id, label: c.name }))]}
            value={cropId}
            onChange={setCropId}
          />
        </>
      )}

      {photo && !result && <Button title={t("disease.analyze")} onPress={analyze} loading={loading} />}
      {loading && (
        <View style={styles.wait}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.waitText}>{t("disease.analyzing")}</Text>
        </View>
      )}

      {result && (
        <>
          <Text style={styles.section}>{t("disease.result")}</Text>
          <DiseaseCard r={result} />
          <Button title={t("disease.takePhoto")} variant="outline" onPress={() => take(true)} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tip: { fontSize: 14, color: colors.muted, marginBottom: 12 },
  preview: { width: "100%", height: 240, borderRadius: radius.lg, backgroundColor: colors.border, marginBottom: 12 },
  row: { flexDirection: "row", gap: 10, marginBottom: 16 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  section: { fontSize: 18, fontWeight: "700", color: colors.text, marginVertical: 12 },
  wait: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
  waitText: { flex: 1, color: colors.muted, fontSize: 14 },
});

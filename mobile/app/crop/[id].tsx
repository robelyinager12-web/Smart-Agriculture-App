import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { ACTIVITY_TYPES, STAGES, STATUSES } from "@/constants/farm";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { addActivity, deleteCrop, fetchCrop, updateCrop } from "@/services/crop";
import { fmtDate, str, today } from "@/utils/forms";

export default function CropDetailScreen() {
  return (
    <FarmerGate>
      <CropDetail />
    </FarmerGate>
  );
}

function CropDetail() {
  const { t } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();

  const crop = useQuery({ queryKey: ["crop", id], queryFn: () => fetchCrop(id), enabled: !!id });

  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<string>("IRRIGATION");
  const [desc, setDesc] = useState("");
  const [date, setDate] = useState(today());
  const [dateError, setDateError] = useState<string | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["crop", id] });
    qc.invalidateQueries({ queryKey: ["crops"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };

  const patch = useMutation({
    mutationFn: (d: { stage?: string; status?: string }) => updateCrop(id, d),
    onSuccess: refresh,
    onError: (e) => setError(errorMessage(e, t)),
  });

  const log = useMutation({
    mutationFn: () => addActivity(id, { type, description: str(desc), activityDate: date }),
    onSuccess: () => {
      setDesc("");
      refresh();
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  const remove = useMutation({
    mutationFn: () => deleteCrop(id),
    onSuccess: () => {
      refresh();
      router.back();
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  const submitActivity = () => {
    setError(null);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return setDateError(t("validation.date"));
    setDateError(null);
    log.mutate();
  };

  const confirmDelete = () =>
    Alert.alert(t("farm.deleteCrop"), t("farm.deleteCropMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("farm.delete"), style: "destructive", onPress: () => remove.mutate() },
    ]);

  if (crop.isLoading) return <Loader />;
  const c = crop.data;

  return (
    <Screen onRefresh={() => crop.refetch()} refreshing={crop.isRefetching}>
      <ScreenHeader title={c?.name ?? t("farm.crops")} />
      {crop.error && <ErrorText message={errorMessage(crop.error, t)} />}
      <ErrorText message={error} />

      {c && (
        <>
          <View style={styles.card}>
            {!!c.variety && <Text style={styles.row}>{t("crop.variety")}: {c.variety}</Text>}
            <Text style={styles.row}>{c.farm?.name}</Text>
            {!!c.areaHectares && <Text style={styles.row}>{t("crop.area")}: {Number(c.areaHectares)}</Text>}
            <Text style={styles.row}>{t("crop.planted")}: {fmtDate(c.plantingDate)}</Text>
            <Text style={styles.row}>{t("crop.harvest")}: {fmtDate(c.expectedHarvestDate)}</Text>
            {!!c.notes && <Text style={styles.row}>{c.notes}</Text>}
          </View>

          <Text style={styles.section}>{t("crop.stage")}</Text>
          <Chips options={STAGES.map((s) => ({ value: s, label: t(`stage.${s}`) }))} value={c.stage}
            onChange={(v) => v !== c.stage && patch.mutate({ stage: v })} />

          <Text style={styles.section}>{t("crop.status")}</Text>
          <Chips options={STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))} value={c.status}
            onChange={(v) => v !== c.status && patch.mutate({ status: v })} />

          <Text style={styles.section}>{t("crop.activities")}</Text>
          {c.activities?.length === 0 && <Text style={styles.empty}>{t("crop.noActivities")}</Text>}
          {c.activities?.map((a) => (
            <View key={a.id} style={styles.activity}>
              <Text style={styles.activityTitle}>{t(`activity.${a.type}`)} · {fmtDate(a.activityDate)}</Text>
              {!!a.description && <Text style={styles.activityBody}>{a.description}</Text>}
            </View>
          ))}

          <View style={styles.form}>
            <Text style={styles.section}>{t("crop.addActivity")}</Text>
            <Chips options={ACTIVITY_TYPES.map((a) => ({ value: a, label: t(`activity.${a}`) }))} value={type} onChange={setType} />
            <Input label={t("crop.description")} value={desc} onChangeText={setDesc} />
            <Input label={t("crop.date")} value={date} onChangeText={setDate} error={dateError ?? undefined}
              keyboardType="numbers-and-punctuation" autoCapitalize="none" />
            <Button title={t("crop.addActivity")} onPress={submitActivity} loading={log.isPending} />
          </View>

          <View style={{ marginTop: 24 }}>
            <Button title={t("farm.delete")} variant="outline" onPress={confirmDelete} loading={remove.isPending} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 6 },
  row: { fontSize: 14, color: colors.text, marginBottom: 4 },
  section: { fontSize: 17, fontWeight: "700", color: colors.text, marginTop: 18, marginBottom: 10 },
  empty: { color: colors.muted, fontSize: 14, marginBottom: 8 },
  activity: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginBottom: 8 },
  activityTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  activityBody: { fontSize: 13, color: colors.muted, marginTop: 2 },
  form: { marginTop: 8 },
});

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Alert, StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { SOIL_TYPES } from "@/constants/farm";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { createFarm, deleteFarm, fetchFarms, updateFarm } from "@/services/farm";
import { num, optNum, str } from "@/utils/forms";

const makeSchema = (t: TFn) =>
  z.object({
    name: z.string().trim().min(2, t("validation.farmName")),
    region: z.string(),
    zone: z.string(),
    woreda: z.string(),
    size: optNum(t("validation.number"), 0.01, 100000),
    soilType: z.string(),
    soilPh: optNum(t("validation.number"), 0, 14),
    irrigation: z.string(),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function AddFarmScreen() {
  return (
    <FarmerGate>
      <AddFarm />
    </FarmerGate>
  );
}

function AddFarm() {
  const { t } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;

  const [error, setError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const farms = useQuery({ queryKey: ["farms", "list"], queryFn: fetchFarms, enabled: editing });
  const farm = editing ? farms.data?.items.find((f) => f.id === id) : undefined;

  const { control, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { name: "", region: "", zone: "", woreda: "", size: "", soilType: "", soilPh: "", irrigation: "" },
  });

  useEffect(() => {
    if (!farm) return;
    reset({
      name: farm.name, region: farm.region ?? "", zone: farm.zone ?? "", woreda: farm.woreda ?? "",
      size: farm.sizeHectares ? String(Number(farm.sizeHectares)) : "",
      soilType: farm.soilType ?? "",
      soilPh: farm.soilPh ? String(Number(farm.soilPh)) : "",
      irrigation: farm.irrigationType ?? "",
    });
    if (farm.latitude != null && farm.longitude != null) setCoords({ lat: farm.latitude, lon: farm.longitude });
  }, [farm, reset]);

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["farms"] });
    qc.invalidateQueries({ queryKey: ["crops"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
    qc.invalidateQueries({ queryKey: ["weather"] });
  };

  const remove = useMutation({
    mutationFn: () => deleteFarm(id as string),
    onSuccess: () => {
      refreshAll();
      router.back();
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  const locate = async () => {
    setLocMsg(null);
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") return setLocMsg(t("farm.locationDenied"));
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      setLocMsg(t("farm.locationSet"));
    } catch {
      setLocMsg(t("farm.locationDenied"));
    } finally {
      setLocating(false);
    }
  };

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    const payload = {
      name: v.name.trim(),
      region: str(v.region), zone: str(v.zone), woreda: str(v.woreda),
      sizeHectares: num(v.size), soilType: str(v.soilType), soilPh: num(v.soilPh), irrigationType: str(v.irrigation),
      latitude: coords?.lat, longitude: coords?.lon,
    };
    try {
      if (editing) await updateFarm(id as string, payload);
      else await createFarm(payload);
      refreshAll();
      router.back();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  const confirmDelete = () =>
    Alert.alert(t("farm.deleteFarm"), t("farm.deleteFarmMsg"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("farm.delete"), style: "destructive", onPress: () => remove.mutate() },
    ]);

  const soil = watch("soilType");

  return (
    <Screen>
      <ScreenHeader title={editing ? t("farm.editFarm") : t("farm.addFarm")} />
      <ErrorText message={error} />

      <FormInput control={control} name="name" label={t("farm.name")} error={errors.name?.message} />
      <FormInput control={control} name="region" label={t("farm.region")} />
      <FormInput control={control} name="zone" label={t("farm.zone")} />
      <FormInput control={control} name="woreda" label={t("farm.woreda")} />
      <FormInput control={control} name="size" label={t("farm.size")} error={errors.size?.message} keyboardType="decimal-pad" />

      <Text style={styles.label}>{t("farm.soilType")}</Text>
      <Chips
        options={SOIL_TYPES.map((s) => ({ value: s, label: t(`soil.${s}`) }))}
        value={SOIL_TYPES.includes(soil as (typeof SOIL_TYPES)[number]) ? soil : undefined}
        onChange={(v) => setValue("soilType", v)}
      />
      <FormInput control={control} name="soilPh" label={t("farm.soilPh")} error={errors.soilPh?.message} keyboardType="decimal-pad" />
      <FormInput control={control} name="irrigation" label={t("farm.irrigation")} />

      <View style={styles.loc}>
        <Text style={styles.hint}>{t("farm.locationHint")}</Text>
        <Button title={t("farm.useLocation")} variant="outline" onPress={locate} loading={locating} />
        {coords && <Text style={styles.coords}>📍 {coords.lat.toFixed(4)}, {coords.lon.toFixed(4)}</Text>}
        {!!locMsg && <Text style={styles.hint}>{locMsg}</Text>}
      </View>

      <Button title={t("farm.save")} onPress={onSubmit} loading={isSubmitting} />
      {editing && (
        <View style={{ marginTop: 12 }}>
          <Button title={t("farm.delete")} variant="outline" onPress={confirmDelete} loading={remove.isPending} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  loc: { marginBottom: 18, gap: 8 },
  hint: { fontSize: 13, color: colors.muted },
  coords: { fontSize: 14, color: colors.primary, fontWeight: "600" },
});

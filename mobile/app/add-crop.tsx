import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { STAGES } from "@/constants/farm";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { createCrop } from "@/services/crop";
import { fetchFarms } from "@/services/farm";
import { num, optDate, optNum, str } from "@/utils/forms";

const makeSchema = (t: TFn) =>
  z.object({
    name: z.string().trim().min(2, t("validation.cropName")),
    variety: z.string(),
    area: optNum(t("validation.number"), 0.01, 100000),
    planting: optDate(t("validation.date")),
    harvest: optDate(t("validation.date")),
    notes: z.string(),
  }).refine((d) => !d.planting || !d.harvest || d.harvest >= d.planting, {
    message: t("validation.harvestAfter"), path: ["harvest"],
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function AddCropScreen() {
  return (
    <FarmerGate>
      <AddCrop />
    </FarmerGate>
  );
}

function AddCrop() {
  const { t } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ farmId?: string }>();
  const farms = useQuery({ queryKey: ["farms", "list"], queryFn: fetchFarms });

  const [farmId, setFarmId] = useState<string | undefined>(params.farmId);
  const [stage, setStage] = useState<string>("PLANNED");
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { name: "", variety: "", area: "", planting: "", harvest: "", notes: "" },
  });

  const items = farms.data?.items ?? [];
  const chosenFarm = farmId ?? (items.length === 1 ? items[0].id : undefined);

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    if (!chosenFarm) return setError(t("validation.farmRequired"));
    try {
      await createCrop({
        farmId: chosenFarm, name: v.name.trim(), variety: str(v.variety), areaHectares: num(v.area),
        plantingDate: str(v.planting), expectedHarvestDate: str(v.harvest), stage, notes: str(v.notes),
      });
      qc.invalidateQueries({ queryKey: ["crops"] });
      qc.invalidateQueries({ queryKey: ["farms"] });
      qc.invalidateQueries({ queryKey: ["stats"] });
      router.back();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  if (farms.isLoading) return <Loader />;

  return (
    <Screen>
      <ScreenHeader title={t("farm.addCrop")} />
      {items.length === 0 ? (
        <>
          <Text style={styles.empty}>{t("farm.needFarm")}</Text>
          <Button title={t("farm.addFarm")} onPress={() => router.replace(href("/add-farm"))} />
        </>
      ) : (
        <>
          <ErrorText message={error} />
          {items.length > 1 && (
            <>
              <Text style={styles.label}>{t("farm.chooseFarm")}</Text>
              <Chips options={items.map((f) => ({ value: f.id, label: f.name }))} value={chosenFarm} onChange={setFarmId} />
            </>
          )}
          <FormInput control={control} name="name" label={t("crop.name")} error={errors.name?.message} />
          <FormInput control={control} name="variety" label={t("crop.variety")} />
          <FormInput control={control} name="area" label={t("crop.area")} error={errors.area?.message} keyboardType="decimal-pad" />
          <FormInput control={control} name="planting" label={t("crop.plantingDate")} error={errors.planting?.message}
            keyboardType="numbers-and-punctuation" autoCapitalize="none" />
          <FormInput control={control} name="harvest" label={t("crop.harvestDate")} error={errors.harvest?.message}
            keyboardType="numbers-and-punctuation" autoCapitalize="none" />

          <Text style={styles.label}>{t("crop.stage")}</Text>
          <Chips options={STAGES.map((s) => ({ value: s, label: t(`stage.${s}`) }))} value={stage} onChange={setStage} />

          <FormInput control={control} name="notes" label={t("crop.notes")} multiline numberOfLines={3}
            style={{ minHeight: 70, textAlignVertical: "top" }} />
          <Button title={t("farm.save")} onPress={onSubmit} loading={isSubmitting} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  empty: { fontSize: 15, color: colors.muted, marginBottom: 16 },
});

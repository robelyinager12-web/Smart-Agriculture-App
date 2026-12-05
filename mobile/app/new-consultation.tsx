import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { PhotoStrip } from "@/components/ui/PhotoStrip";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { usePhotos } from "@/hooks/usePhotos";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { createConsultation } from "@/services/consultation";
import { fetchCrops } from "@/services/crop";

const makeSchema = (t: TFn) =>
  z.object({
    subject: z.string().trim().min(3, t("validation.subject")).max(150),
    message: z.string().trim().min(1, t("validation.messageRequired")).max(2000),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function NewConsultationScreen() {
  return (
    <FarmerGate>
      <NewConsultation />
    </FarmerGate>
  );
}

function NewConsultation() {
  const { t } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const crops = useQuery({ queryKey: ["crops", "list"], queryFn: fetchCrops });
  const [cropId, setCropId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const photos = usePhotos(3, setError);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { subject: "", message: "" },
  });

  const onSubmit = handleSubmit(async (v) => {
    if (photos.uploading) return;
    setError(null);
    try {
      const c = await createConsultation({
        subject: v.subject.trim(), message: v.message.trim(), imageUrls: photos.images, cropId: cropId || undefined,
      });
      qc.invalidateQueries({ queryKey: ["consultations"] });
      router.replace(href(`/consultation/${c.id}`));
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  const items = crops.data?.items ?? [];

  return (
    <Screen>
      <ScreenHeader title={t("consult.new")} />
      <ErrorText message={error} />
      <FormInput control={control} name="subject" label={t("consult.subject")} error={errors.subject?.message} />
      <FormInput control={control} name="message" label={t("consult.message")} error={errors.message?.message}
        multiline numberOfLines={5} style={{ minHeight: 110, textAlignVertical: "top" }} />

      <Text style={styles.label}>{t("consult.photos")}</Text>
      <PhotoStrip images={photos.images} uploading={photos.uploading} canAdd={photos.canAdd} onAdd={photos.pick} onRemove={photos.remove} />

      {items.length > 0 && (
        <>
          <Text style={styles.label}>{t("consult.crop")}</Text>
          <Chips options={[{ value: "", label: "—" }, ...items.map((c) => ({ value: c.id, label: c.name }))]} value={cropId} onChange={setCropId} />
        </>
      )}
      <Button title={t("consult.send")} onPress={onSubmit} loading={isSubmitting} disabled={photos.uploading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
});

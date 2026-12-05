import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { createResource } from "@/services/resource";
import { str } from "@/utils/forms";

const TYPES = ["ARTICLE", "TUTORIAL", "GUIDE", "VIDEO", "PEST_DISEASE"] as const;

const makeSchema = (t: TFn) =>
  z.object({
    titleEn: z.string().trim().min(3, t("validation.title")).max(200),
    titleAm: z.string().max(200),
    contentEn: z.string().max(20000),
    contentAm: z.string().max(20000),
    videoUrl: z.string().trim().refine((v) => v === "" || /^https:\/\/\S+$/.test(v), t("validation.url")),
    category: z.string().max(80),
  }).refine((d) => d.contentEn.trim() || d.contentAm.trim() || d.videoUrl.trim(), {
    message: t("validation.contentOrVideo"), path: ["contentEn"],
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function AddResourceScreen() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [type, setType] = useState<string>("ARTICLE");
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { titleEn: "", titleAm: "", contentEn: "", contentAm: "", videoUrl: "", category: "" },
  });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await createResource({
        type, titleEn: v.titleEn.trim(), titleAm: str(v.titleAm), contentEn: str(v.contentEn), contentAm: str(v.contentAm),
        videoUrl: str(v.videoUrl), category: str(v.category), isPublished: true,
      });
      qc.invalidateQueries({ queryKey: ["resources"] });
      router.back();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;
  if (user?.role !== "EXPERT" && user?.role !== "ADMIN") {
    return (
      <Screen>
        <ScreenHeader title={t("learn.add")} />
        <Text style={{ color: colors.muted, fontSize: 15 }}>{t("learn.onlyExperts")}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title={t("learn.add")} />
      <ErrorText message={error} />
      <Text style={styles.label}>{t("learn.type")}</Text>
      <Chips options={TYPES.map((x) => ({ value: x, label: t(`resourceType.${x}`) }))} value={type} onChange={setType} />
      <FormInput control={control} name="titleEn" label={t("learn.titleEn")} error={errors.titleEn?.message} />
      <FormInput control={control} name="titleAm" label={t("learn.titleAm")} />
      <FormInput control={control} name="contentEn" label={t("learn.contentEn")} error={errors.contentEn?.message}
        multiline numberOfLines={6} style={{ minHeight: 120, textAlignVertical: "top" }} />
      <FormInput control={control} name="contentAm" label={t("learn.contentAm")}
        multiline numberOfLines={6} style={{ minHeight: 120, textAlignVertical: "top" }} />
      <FormInput control={control} name="videoUrl" label={t("learn.videoUrl")} error={errors.videoUrl?.message}
        autoCapitalize="none" autoCorrect={false} keyboardType="url" />
      <FormInput control={control} name="category" label={t("learn.category")} />
      <Button title={t("learn.publish")} onPress={onSubmit} loading={isSubmitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
});

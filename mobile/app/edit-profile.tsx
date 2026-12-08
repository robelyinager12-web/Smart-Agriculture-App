import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchFullProfile, updateProfile } from "@/services/profile";

const makeSchema = (t: TFn) =>
  z.object({
    fullName: z.string().trim().min(2, t("validation.name")).max(100),
    region: z.string().max(100),
    zone: z.string().max(100),
    woreda: z.string().max(100),
    kebele: z.string().max(100),
    bio: z.string().max(500),
    businessName: z.string().max(150),
    address: z.string().max(250),
    specialization: z.string().max(100),
    qualifications: z.string().max(500),
    years: z.string().refine((v) => v.trim() === "" || (/^\d{1,2}$/.test(v.trim()) && Number(v) <= 70), t("validation.number")),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

const EMPTY: Form = {
  fullName: "", region: "", zone: "", woreda: "", kebele: "", bio: "",
  businessName: "", address: "", specialization: "", qualifications: "", years: "",
};

export default function EditProfileScreen() {
  const { t } = useI18n();
  const { status, refreshUser } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const profile = useQuery({ queryKey: ["profile"], queryFn: fetchFullProfile, enabled: status === "signedIn" });

  const { control, handleSubmit, reset, setError: setFieldError, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    const p = profile.data;
    if (!p) return;
    reset({
      fullName: p.fullName,
      region: p.farmerProfile?.region ?? "", zone: p.farmerProfile?.zone ?? "",
      woreda: p.farmerProfile?.woreda ?? "", kebele: p.farmerProfile?.kebele ?? "",
      bio: p.farmerProfile?.bio ?? p.expertProfile?.bio ?? "",
      businessName: p.buyerProfile?.businessName ?? "", address: p.buyerProfile?.address ?? "",
      specialization: p.expertProfile?.specialization ?? "", qualifications: p.expertProfile?.qualifications ?? "",
      years: p.expertProfile ? String(p.expertProfile.yearsExperience) : "",
    });
  }, [profile.data, reset]);

  const role = profile.data?.role;

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    const payload: Record<string, unknown> = { fullName: v.fullName.trim() };
    if (role === "FARMER") {
      Object.assign(payload, { region: v.region.trim(), zone: v.zone.trim(), woreda: v.woreda.trim(), kebele: v.kebele.trim(), bio: v.bio.trim() });
    } else if (role === "BUYER") {
      Object.assign(payload, { businessName: v.businessName.trim(), address: v.address.trim() });
    } else if (role === "EXPERT") {
      if (v.specialization.trim().length < 2) return setFieldError("specialization", { message: t("validation.specialization") });
      Object.assign(payload, {
        specialization: v.specialization.trim(), qualifications: v.qualifications.trim(),
        yearsExperience: v.years.trim() === "" ? 0 : Number(v.years), bio: v.bio.trim(),
      });
    }
    try {
      await updateProfile(payload);
      await refreshUser();
      qc.invalidateQueries({ queryKey: ["profile"] });
      router.back();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  if (status === "loading" || profile.isLoading) return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  return (
    <Screen>
      <ScreenHeader title={t("profile.edit")} />
      <ErrorText message={error} />
      {profile.error && <ErrorText message={errorMessage(profile.error, t)} />}

      <FormInput control={control} name="fullName" label={t("auth.fullName")} error={errors.fullName?.message} />

      {role === "FARMER" && (
        <>
          <FormInput control={control} name="region" label={t("farm.region")} />
          <FormInput control={control} name="zone" label={t("farm.zone")} />
          <FormInput control={control} name="woreda" label={t("farm.woreda")} />
          <FormInput control={control} name="kebele" label={t("profile.kebele")} />
          <FormInput control={control} name="bio" label={t("profile.bio")} multiline numberOfLines={3} style={{ minHeight: 80, textAlignVertical: "top" }} />
        </>
      )}

      {role === "BUYER" && (
        <>
          <FormInput control={control} name="businessName" label={t("profile.businessName")} />
          <FormInput control={control} name="address" label={t("profile.address")} />
        </>
      )}

      {role === "EXPERT" && (
        <>
          <Text style={styles.status}>
            {profile.data?.expertProfile?.isVerified ? `✅ ${t("profile.verified")}` : `⏳ ${t("profile.pendingVerification")}`}
          </Text>
          <FormInput control={control} name="specialization" label={t("profile.specialization")} error={errors.specialization?.message} />
          <FormInput control={control} name="qualifications" label={t("profile.qualifications")} multiline numberOfLines={3} style={{ minHeight: 80, textAlignVertical: "top" }} />
          <FormInput control={control} name="years" label={t("profile.years")} error={errors.years?.message} keyboardType="number-pad" />
          <FormInput control={control} name="bio" label={t("profile.bio")} multiline numberOfLines={3} style={{ minHeight: 80, textAlignVertical: "top" }} />
        </>
      )}

      <Button title={t("farm.save")} onPress={onSubmit} loading={isSubmitting} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { fontSize: 14, color: colors.muted, marginBottom: 12 },
});

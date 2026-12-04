import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { forgotPassword, resetPassword } from "@/services/auth";

const makeSchema = (t: TFn) =>
  z.object({
    identifier: z.string().trim().min(3, t("validation.identifier")),
    code: z.string().trim(),
    newPassword: z.string(),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function ForgotPassword() {
  const { t } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { identifier: "", code: "", newPassword: "" },
  });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      if (step === 1) {
        await forgotPassword(v.identifier.trim());
        setInfo(t("forgot.sent"));
        setStep(2);
        return;
      }
      if (v.code.length < 6) return setFieldError("code", { message: t("validation.code") });
      if (v.newPassword.length < 8 || !/[A-Za-z]/.test(v.newPassword) || !/\d/.test(v.newPassword)) {
        return setFieldError("newPassword", { message: t("validation.passwordRules") });
      }
      await resetPassword(v.code, v.newPassword);
      setInfo(t("forgot.done"));
      setTimeout(() => router.replace("/login" as never), 1200);
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  return (
    <Screen>
      <Text style={styles.title}>{t("forgot.title")}</Text>
      {step === 1 && <Text style={styles.intro}>{t("forgot.intro")}</Text>}
      {!!info && <Text style={styles.info}>{info}</Text>}
      <ErrorText message={error} />

      <FormInput control={control} name="identifier" label={t("auth.emailOrPhone")} error={errors.identifier?.message}
        autoCapitalize="none" autoCorrect={false} editable={step === 1} />
      {step === 2 && (
        <>
          <FormInput control={control} name="code" label={t("forgot.code")} error={errors.code?.message}
            autoCapitalize="none" autoCorrect={false} />
          <FormInput control={control} name="newPassword" label={t("forgot.newPassword")} error={errors.newPassword?.message}
            secure autoCapitalize="none" />
        </>
      )}

      <Button title={step === 1 ? t("forgot.send") : t("forgot.reset")} onPress={onSubmit} loading={isSubmitting} />
      <Button title={t("common.back")} variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 16 },
  intro: { fontSize: 15, color: colors.muted, marginBottom: 16 },
  info: { fontSize: 14, color: colors.primary, marginBottom: 12 },
});

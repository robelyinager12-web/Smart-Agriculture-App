import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";

const ROLES = ["FARMER", "BUYER", "EXPERT"] as const;

const makeSchema = (t: TFn) =>
  z.object({
    fullName: z.string().trim().min(2, t("validation.name")),
    emailOrPhone: z.string().trim().min(3, t("validation.identifier")),
    password: z.string().min(8, t("validation.passwordRules"))
      .regex(/[A-Za-z]/, t("validation.passwordRules")).regex(/\d/, t("validation.passwordRules")),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function Register() {
  const { t, lang } = useI18n();
  const { signUp } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<(typeof ROLES)[number]>("FARMER");
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { fullName: "", emailOrPhone: "", password: "" },
  });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    const contact = v.emailOrPhone.trim();
    try {
      await signUp({
        fullName: v.fullName.trim(),
        ...(contact.includes("@") ? { email: contact.toLowerCase() } : { phone: contact }),
        password: v.password,
        role,
        language: lang === "am" ? "AM" : "EN",
      });
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  return (
    <Screen>
      <LanguageSwitch />
      <Text style={styles.title}>{t("auth.register")}</Text>

      <ErrorText message={error} />
      <FormInput control={control} name="fullName" label={t("auth.fullName")} error={errors.fullName?.message} />
      <FormInput control={control} name="emailOrPhone" label={t("auth.emailOrPhone")} error={errors.emailOrPhone?.message}
        autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
      <FormInput control={control} name="password" label={t("auth.password")} error={errors.password?.message}
        secure autoCapitalize="none" />

      <Text style={styles.label}>{t("auth.iAm")}</Text>
      <View style={styles.roles}>
        {ROLES.map((r) => (
          <Pressable key={r} onPress={() => setRole(r)} accessibilityRole="radio" accessibilityState={{ selected: role === r }}
            style={[styles.chip, role === r && styles.chipActive]}>
            <Text style={[styles.chipText, role === r && { color: colors.white }]}>{t(`role.${r}`)}</Text>
          </Pressable>
        ))}
      </View>

      <Button title={t("auth.register")} onPress={onSubmit} loading={isSubmitting} />
      <View style={{ height: 12 }} />
      <Button title={t("auth.haveAccount")} variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 16 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  roles: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.primary },
  chipActive: { backgroundColor: colors.primary },
  chipText: { color: colors.primary, fontWeight: "600" },
});

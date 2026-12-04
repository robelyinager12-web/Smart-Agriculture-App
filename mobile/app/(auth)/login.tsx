import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";

const makeSchema = (t: TFn) =>
  z.object({
    identifier: z.string().trim().min(3, t("validation.identifier")),
    password: z.string().min(1, t("validation.password")),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function Login() {
  const { t } = useI18n();
  const { signIn } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { identifier: "", password: "" },
  });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await signIn(v.identifier.trim(), v.password);
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  return (
    <Screen>
      <LanguageSwitch />
      <View style={styles.header}>
        <Text style={styles.logo}>🌱</Text>
        <Text style={styles.title}>{t("app.name")}</Text>
        <Text style={styles.subtitle}>{t("auth.subtitle")}</Text>
      </View>

      <ErrorText message={error} />
      <FormInput control={control} name="identifier" label={t("auth.emailOrPhone")} error={errors.identifier?.message}
        autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
      <FormInput control={control} name="password" label={t("auth.password")} error={errors.password?.message}
        secure autoCapitalize="none" />

      <Button title={t("auth.login")} onPress={onSubmit} loading={isSubmitting} />
      <View style={{ height: 12 }} />
      <Button title={t("auth.forgot")} variant="link" onPress={() => router.push(href("/forgot-password"))} />
      <Button title={t("auth.noAccount")} variant="outline" onPress={() => router.push(href("/register"))} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", marginVertical: 24 },
  logo: { fontSize: 48 },
  title: { fontSize: 28, fontWeight: "700", color: colors.primary, marginTop: 8 },
  subtitle: { fontSize: 15, color: colors.muted, textAlign: "center", marginTop: 8 },
});

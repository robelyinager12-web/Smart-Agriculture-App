import Constants from "expo-constants";
import { Redirect, useRouter } from "expo-router";
import { Linking, StyleSheet, Switch, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { usePush } from "@/hooks/usePush";
import { useI18n } from "@/i18n";
import { confirmAction } from "@/utils/confirm";

export default function SettingsScreen() {
  const { t } = useI18n();
  const { user, status, signOut } = useAuth();
  const router = useRouter();
  const push = usePush();

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const canToggle = !["checking", "unsupported", "expo-go"].includes(push.state);
  const on = push.state === "enabled";

  return (
    <Screen>
      <ScreenHeader title={t("settings.title")} />

      <Text style={styles.section}>{t("settings.account")}</Text>
      {user && (
        <View style={styles.card}>
          <Text style={styles.name}>{user.fullName}</Text>
          <Text style={styles.meta}>{t(`role.${user.role}`)}</Text>
          <Text style={styles.meta}>{user.email ?? user.phone}</Text>
        </View>
      )}
      <Button title={t("profile.edit")} variant="outline" onPress={() => router.push(href("/edit-profile"))} />

      <Text style={styles.section}>{t("settings.language")}</Text>
      <LanguageSwitch />

      <Text style={styles.section}>{t("settings.push")}</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>{t("settings.push")}</Text>
          <Switch
            value={on}
            disabled={!canToggle}
            onValueChange={(v) => (v ? push.turnOn() : push.turnOff())}
            accessibilityLabel={t("settings.push")}
            trackColor={{ false: colors.border, true: colors.secondary }}
            thumbColor={on ? colors.primary : colors.white}
          />
        </View>
        <Text style={styles.meta}>{t(`settings.push.${push.state}`)}</Text>
        {push.state === "denied" && (
          <View style={{ marginTop: 10 }}>
            <Button title={t("settings.openSettings")} variant="outline" onPress={() => Linking.openSettings()} />
          </View>
        )}
      </View>

      <Text style={styles.section}>{t("settings.about")}</Text>
      <View style={styles.card}>
        <Text style={styles.meta}>{t("app.name")} · {t("settings.version")} {Constants.expoConfig?.version ?? "1.0.0"}</Text>
        <Text style={[styles.meta, { marginTop: 8 }]}>{t("settings.guidance")}</Text>
      </View>

      <View style={{ marginTop: 20 }}>
        <Button
          title={t("common.signOut")}
          variant="outline"
          onPress={() => confirmAction(t("settings.signOutConfirm"), "", t("common.signOut"), t("common.cancel"), () => signOut(), false)}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 17, fontWeight: "700", color: colors.text, marginTop: 20, marginBottom: 10 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  label: { fontSize: 15, fontWeight: "600", color: colors.text },
  name: { fontSize: 18, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
});

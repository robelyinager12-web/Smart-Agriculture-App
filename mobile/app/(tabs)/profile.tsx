import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";

export default function Profile() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  return (
    <Screen>
      <Text style={styles.title}>{t("profile.title")}</Text>
      {user && (
        <View style={styles.card}>
          <Text style={styles.name}>{user.fullName}</Text>
          <Text style={styles.meta}>{t(`role.${user.role}`)}</Text>
          <Text style={styles.meta}>{user.email ?? user.phone}</Text>
        </View>
      )}
      <Text style={styles.label}>{t("common.language")}</Text>
      <LanguageSwitch />
      <View style={{ height: 24 }} />
      <Button title={t("common.signOut")} variant="outline" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 16 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, marginBottom: 24 },
  name: { fontSize: 20, fontWeight: "700", color: colors.text },
  meta: { fontSize: 14, color: colors.muted, marginTop: 4 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
});

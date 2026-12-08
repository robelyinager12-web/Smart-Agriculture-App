import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";

export default function Profile() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  const router = useRouter();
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
      <Button title={t("profile.edit")} onPress={() => router.push(href("/edit-profile"))} />
      <View style={{ height: 10 }} />
      <Button title={t("settings.title")} variant="outline" onPress={() => router.push(href("/settings"))} />
      <View style={{ height: 10 }} />
      <Button title={t("common.signOut")} variant="link" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 16 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, marginBottom: 20 },
  name: { fontSize: 20, fontWeight: "700", color: colors.text },
  meta: { fontSize: 14, color: colors.muted, marginTop: 4 },
});

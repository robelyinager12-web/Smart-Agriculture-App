import { StyleSheet, Text } from "react-native";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";

export default function Home() {
  const { t } = useI18n();
  const { user } = useAuth();
  return (
    <Screen>
      <Text style={styles.title}>{t("home.welcome")}{user ? `, ${user.fullName}` : ""} 👋</Text>
      <Text style={styles.text}>{t("soon")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "700", color: colors.primary, marginVertical: 16 },
  text: { fontSize: 15, color: colors.muted },
});

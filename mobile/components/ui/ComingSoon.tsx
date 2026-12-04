import { StyleSheet, Text } from "react-native";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/constants/colors";
import { useI18n } from "@/i18n";

export function ComingSoon({ title }: { title: string }) {
  const { t } = useI18n();
  return (
    <Screen>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{t("soon")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 16 },
  text: { fontSize: 15, color: colors.muted },
});

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useI18n } from "@/i18n";

export function ScreenHeader({ title }: { title: string }) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.back")}
        hitSlop={12}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(href("/(tabs)")))}
      >
        <Ionicons name="arrow-back" size={26} color={colors.primary} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  title: { fontSize: 24, fontWeight: "700", color: colors.primary },
});

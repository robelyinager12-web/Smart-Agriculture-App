import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export default function AiAssistant() {
  const { t } = useI18n();
  const { user } = useAuth();
  const router = useRouter();
  const farmer = user?.role === "FARMER";

  const items: { title: string; desc: string; icon: IconName; path: string; show: boolean }[] = [
    { title: t("ai.chat"), desc: t("ai.chatDesc"), icon: "chatbubbles", path: "/chat", show: true },
    { title: t("ai.disease"), desc: t("ai.diseaseDesc"), icon: "camera", path: "/disease-detection", show: farmer },
    { title: t("ai.history"), desc: t("ai.historyDesc"), icon: "time", path: "/disease-history", show: farmer },
    { title: t("ai.fertilizer"), desc: t("ai.fertilizerDesc"), icon: "flask", path: "/fertilizer", show: farmer },
    { title: t("ai.advisor"), desc: t("ai.advisorDesc"), icon: "bulb", path: "/crop-advisor", show: farmer },
  ];

  return (
    <Screen>
      <Text style={styles.title}>{t("ai.title")}</Text>
      {items.filter((i) => i.show).map((i) => (
        <Pressable key={i.path} accessibilityRole="button" onPress={() => router.push(href(i.path))} style={styles.card}>
          <View style={styles.icon}><Ionicons name={i.icon} size={26} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{i.title}</Text>
            <Text style={styles.cardDesc}>{i.desc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </Pressable>
      ))}
      <Text style={styles.note}>{t("ai.disclaimer")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "700", color: colors.primary, marginVertical: 12 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  cardDesc: { fontSize: 13, color: colors.muted, marginTop: 2 },
  note: { fontSize: 12, color: colors.muted, marginTop: 12 },
});

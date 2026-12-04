import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/constants/colors";

interface Props {
  label: string;
  value: number | string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}

export function StatCard({ label, value, icon }: Props) {
  return (
    <View style={styles.card} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={22} color={colors.primary} />
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label} numberOfLines={2}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 96, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, alignItems: "flex-start" },
  value: { fontSize: 26, fontWeight: "700", color: colors.text, marginTop: 6 },
  label: { fontSize: 13, color: colors.muted, marginTop: 2 },
});

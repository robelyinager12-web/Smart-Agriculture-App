import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { api } from "@/services/api";

export function LanguageSwitch() {
  const { lang, setLanguage } = useI18n();
  const { status } = useAuth();

  const choose = (code: "en" | "am") => {
    setLanguage(code);
    // Keeps the account's language in sync when signed in. Best effort only.
    if (status === "signedIn") api.put("/users/profile", { language: code === "am" ? "AM" : "EN" }).catch(() => {});
  };

  return (
    <View style={styles.row}>
      {([["en", "English"], ["am", "አማርኛ"]] as const).map(([code, label]) => (
        <Pressable
          key={code}
          onPress={() => choose(code)}
          accessibilityRole="button"
          accessibilityState={{ selected: lang === code }}
          style={[styles.chip, lang === code && styles.active]}
        >
          <Text style={[styles.text, lang === code && { color: colors.white }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, justifyContent: "flex-end", marginBottom: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, borderColor: colors.primary },
  active: { backgroundColor: colors.primary },
  text: { color: colors.primary, fontWeight: "600" },
});

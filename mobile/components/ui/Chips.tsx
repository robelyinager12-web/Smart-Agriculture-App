import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/colors";

interface Option { value: string; label: string }
interface Props {
  options: Option[];
  value: string | undefined;
  onChange: (v: string) => void;
}

export function Chips({ options, value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[styles.chip, on && styles.on]}
          >
            <Text style={[styles.text, on && { color: colors.white }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 20, borderWidth: 1.5, borderColor: colors.primary },
  on: { backgroundColor: colors.primary },
  text: { color: colors.primary, fontWeight: "600", fontSize: 14 },
});

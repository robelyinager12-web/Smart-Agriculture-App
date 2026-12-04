import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius } from "@/constants/colors";

export interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  secure?: boolean;
}

export function Input({ label, error, secure, style, ...rest }: InputProps) {
  const [hidden, setHidden] = useState(!!secure);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, !!error && { borderColor: colors.error }]}>
        <TextInput
          {...rest}
          accessibilityLabel={label}
          secureTextEntry={hidden}
          placeholderTextColor={colors.muted}
          style={[styles.input, style]}
        />
        {secure && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button">
            <Ionicons name={hidden ? "eye-off" : "eye"} size={22} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 6 },
  field: {
    flexDirection: "row", alignItems: "center", minHeight: 48, paddingHorizontal: 12,
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.white,
  },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 10 },
  error: { color: colors.error, fontSize: 13, marginTop: 4 },
});

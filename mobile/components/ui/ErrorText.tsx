import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/constants/colors";

export function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#FDECEA", borderRadius: radius.md, padding: 12, marginBottom: 14 },
  text: { color: colors.error, fontSize: 14 },
});

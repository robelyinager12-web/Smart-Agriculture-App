import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/constants/colors";
import { useI18n } from "@/i18n";
import { thumb } from "@/utils/format";

interface Props {
  images: string[];
  uploading: boolean;
  canAdd: boolean;
  onAdd: () => void;
  onRemove: (url: string) => void;
}

export function PhotoStrip({ images, uploading, canAdd, onAdd, onRemove }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.row}>
      {images.map((url) => (
        <View key={url}>
          <Image source={{ uri: thumb(url, 200) }} style={styles.photo} />
          <Pressable onPress={() => onRemove(url)} style={styles.remove} accessibilityRole="button" accessibilityLabel="Remove photo" hitSlop={8}>
            <Text style={styles.removeText}>×</Text>
          </Pressable>
        </View>
      ))}
      {canAdd && (
        <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={t("market.addPhoto")} style={[styles.photo, styles.add]}>
          {uploading ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.addText}>＋{"\n"}{t("market.addPhoto")}</Text>}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  photo: { width: 80, height: 80, borderRadius: radius.md, backgroundColor: colors.border },
  add: { alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primary, backgroundColor: colors.white },
  addText: { color: colors.primary, textAlign: "center", fontWeight: "600", fontSize: 12 },
  remove: { position: "absolute", top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.error, alignItems: "center", justifyContent: "center" },
  removeText: { color: colors.white, fontSize: 16, fontWeight: "700", lineHeight: 18 },
});

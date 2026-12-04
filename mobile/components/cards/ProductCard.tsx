import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/constants/colors";
import { useI18n } from "@/i18n";
import { unitLabel } from "@/i18n/helpers";
import { money, qtyStr, thumb } from "@/utils/format";
import type { Product } from "@/types";

export function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const { t } = useI18n();
  const img = product.imageUrls[0];
  const unit = unitLabel(t, product.unit);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={product.name} style={styles.card}>
      {img ? (
        <Image source={{ uri: thumb(img, 300) }} style={styles.img} accessibilityIgnoresInvertColors />
      ) : (
        <View style={[styles.img, styles.placeholder]}>
          <Ionicons name="leaf" size={32} color={colors.secondary} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.price}>{money(product.pricePerUnit)} / {unit}</Text>
        <Text style={styles.meta}>{qtyStr(product.quantityAvailable)} {unit} {t("market.available")}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {[product.region, product.seller?.fullName].filter(Boolean).join(" · ")}
        </Text>
      </View>
      {product.status !== "AVAILABLE" && (
        <View style={styles.badge}><Text style={styles.badgeText}>{t(`productStatus.${product.status}`)}</Text></View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: 12, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 10, marginBottom: 10 },
  img: { width: 92, height: 92, borderRadius: radius.md, backgroundColor: colors.border },
  placeholder: { alignItems: "center", justifyContent: "center" },
  name: { fontSize: 16, fontWeight: "700", color: colors.text },
  price: { fontSize: 15, fontWeight: "700", color: colors.primary, marginTop: 4 },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  badge: { position: "absolute", top: 8, right: 8, backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 3, paddingHorizontal: 8 },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: "700" },
});

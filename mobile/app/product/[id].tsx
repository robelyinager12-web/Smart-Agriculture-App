import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Image, Linking, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { categoryName, unitLabel } from "@/i18n/helpers";
import { errorMessage } from "@/services/api";
import { createOrder } from "@/services/order";
import { deleteProduct, fetchProduct } from "@/services/product";
import { confirmAction } from "@/utils/confirm";
import { str } from "@/utils/forms";
import { money, qtyStr, thumb } from "@/utils/format";

export default function ProductDetail() {
  const { t, lang } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();

  const product = useQuery({ queryKey: ["product", id], queryFn: () => fetchProduct(id), enabled: !!id && status === "signedIn" });

  const [quantity, setQuantity] = useState("1");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
    qc.invalidateQueries({ queryKey: ["orders"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };

  const order = useMutation({
    mutationFn: () =>
      createOrder({
        items: [{ productId: id, quantity: Number(quantity.trim().replace(",", ".")) }],
        deliveryAddress: str(address),
        note: str(note),
      }),
    onSuccess: () => {
      refreshAll();
      router.replace(href("/orders"));
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  const remove = useMutation({
    mutationFn: () => deleteProduct(id),
    onSuccess: (res) => {
      refreshAll();
      if (res.hidden) Alert.alert(t("market.deletedHidden"));
      router.replace(href("/(tabs)/marketplace"));
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const p = product.data;
  const isOwner = !!p && user?.id === p.sellerId;
  const isBuyer = user?.role === "BUYER";
  const unit = p ? unitLabel(t, p.unit) : "";
  const qtyNum = Number(quantity.trim().replace(",", "."));
  const total = p && Number.isFinite(qtyNum) ? qtyNum * Number(p.pricePerUnit) : 0;

  const submit = () => {
    setError(null);
    if (!p) return;
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) return setQtyError(t("validation.orderQty"));
    if (qtyNum > Number(p.quantityAvailable)) return setQtyError(t("validation.qtyTooHigh"));
    setQtyError(null);
    order.mutate();
  };

  return (
    <Screen onRefresh={() => product.refetch()} refreshing={product.isRefetching}>
      <ScreenHeader title={p?.name ?? t("market.title")} />
      {product.isLoading && <Loader />}
      {product.error && <ErrorText message={errorMessage(product.error, t)} />}
      <ErrorText message={error} />

      {p && (
        <>
          {p.imageUrls.length > 0 && (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {p.imageUrls.map((u) => (
                <Image key={u} source={{ uri: thumb(u, 900) }} style={{ width: width - 40, height: 230, borderRadius: radius.lg }} />
              ))}
            </ScrollView>
          )}

          <Text style={styles.price}>{money(p.pricePerUnit)} / {unit}</Text>
          <Text style={styles.meta}>
            {qtyStr(p.quantityAvailable)} {unit} {t("market.available")}
            {p.status !== "AVAILABLE" ? ` · ${t(`productStatus.${p.status}`)}` : ""}
          </Text>
          <Text style={styles.meta}>{categoryName(lang, p.category)}{p.region ? ` · ${p.region}` : ""}</Text>
          {!!p.description && <Text style={styles.desc}>{p.description}</Text>}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("market.seller")}</Text>
            <Text style={styles.sellerName}>{p.seller?.fullName}</Text>
            {!isOwner && !!p.seller?.phone && (
              <Button title={`${t("market.call")} ${p.seller.phone}`} variant="outline" onPress={() => Linking.openURL(`tel:${p.seller?.phone}`)} />
            )}
            {!isOwner && !!p.seller?.email && (
              <Button title={`${t("market.email")}: ${p.seller.email}`} variant="link" onPress={() => Linking.openURL(`mailto:${p.seller?.email}`)} />
            )}
          </View>

          {isOwner && (
            <>
              <Text style={styles.meta}>{t("market.ownProduct")}</Text>
              <View style={{ height: 10 }} />
              <Button title={t("market.editProduct")} onPress={() => router.push(href(`/add-product?id=${p.id}`))} />
              <View style={{ height: 10 }} />
              <Button title={t("farm.delete")} variant="outline" loading={remove.isPending}
                onPress={() => confirmAction(t("market.deleteProduct"), t("market.deleteProductMsg"), t("farm.delete"), t("common.cancel"), () => remove.mutate())} />
            </>
          )}

          {!isOwner && isBuyer && p.status === "AVAILABLE" && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t("market.requestPurchase")}</Text>
              <Input label={`${t("market.quantity")} (${unit})`} value={quantity} onChangeText={setQuantity}
                keyboardType="decimal-pad" error={qtyError ?? undefined} />
              <Input label={t("market.deliveryAddress")} value={address} onChangeText={setAddress} />
              <Input label={t("market.note")} value={note} onChangeText={setNote} />
              <Text style={styles.total}>{t("market.total")}: {money(total)}</Text>
              <Button title={t("market.sendRequest")} onPress={submit} loading={order.isPending} />
            </View>
          )}

          {!isOwner && !isBuyer && <Text style={styles.meta}>{t("market.onlyBuyers")}</Text>}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  price: { fontSize: 24, fontWeight: "700", color: colors.primary },
  meta: { fontSize: 14, color: colors.muted, marginTop: 4 },
  desc: { fontSize: 15, color: colors.text, marginTop: 12, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, marginVertical: 14 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 8 },
  sellerName: { fontSize: 15, color: colors.text, marginBottom: 8 },
  total: { fontSize: 17, fontWeight: "700", color: colors.text, marginBottom: 12 },
});

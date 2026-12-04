import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { Chips } from "@/components/ui/Chips";
import { ErrorText } from "@/components/ui/ErrorText";
import { FarmerGate } from "@/components/ui/FarmerGate";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { PRODUCT_STATUSES, UNITS } from "@/constants/market";
import { TFn, useI18n } from "@/i18n";
import { categoryName, unitLabel } from "@/i18n/helpers";
import { errorMessage } from "@/services/api";
import { createProduct, fetchCategories, fetchProduct, updateProduct } from "@/services/product";
import { uploadImage } from "@/services/upload";
import { thumb } from "@/utils/format";
import { str } from "@/utils/forms";

const toNum = (v: string) => Number(v.trim().replace(",", "."));

const makeSchema = (t: TFn) =>
  z.object({
    name: z.string().trim().min(2, t("validation.productName")),
    description: z.string(),
    price: z.string().refine((v) => toNum(v) > 0, t("validation.price")),
    quantity: z.string().refine((v) => v.trim() !== "" && toNum(v) >= 0, t("validation.quantity")),
    region: z.string(),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function AddProductScreen() {
  return (
    <FarmerGate>
      <AddProduct />
    </FarmerGate>
  );
}

function AddProduct() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;

  const cats = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: 3_600_000 });
  const existing = useQuery({ queryKey: ["product", id], queryFn: () => fetchProduct(id as string), enabled: editing });

  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [unit, setUnit] = useState<string>("kg");
  const [pstatus, setPstatus] = useState<string>("AVAILABLE");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { name: "", description: "", price: "", quantity: "", region: "" },
  });

  useEffect(() => {
    const p = existing.data;
    if (!p) return;
    reset({
      name: p.name, description: p.description ?? "", price: String(Number(p.pricePerUnit)),
      quantity: String(Number(p.quantityAvailable)), region: p.region ?? "",
    });
    setCategoryId(p.categoryId);
    setUnit(p.unit);
    setPstatus(p.status);
    setImages(p.imageUrls);
  }, [existing.data, reset]);

  const pickPhoto = async () => {
    if (images.length >= 5 || uploading) return;
    setError(null);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      const asset = res.assets[0];
      const url = await uploadImage(asset.uri, asset.mimeType);
      setImages((prev) => [...prev, url]);
    } catch (e) {
      setError(errorMessage(e, t));
    } finally {
      setUploading(false);
    }
  };

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    if (!categoryId) return setError(t("validation.category"));
    if (uploading) return;
    try {
      if (editing) {
        await updateProduct(id as string, {
          categoryId, name: v.name.trim(), description: v.description.trim(), pricePerUnit: toNum(v.price), unit,
          quantityAvailable: toNum(v.quantity), imageUrls: images, region: v.region.trim(), status: pstatus,
        });
      } else {
        await createProduct({
          categoryId, name: v.name.trim(), description: str(v.description), pricePerUnit: toNum(v.price), unit,
          quantityAvailable: toNum(v.quantity), imageUrls: images, region: str(v.region),
        });
      }
      refreshAll();
      router.back();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  if (editing && existing.isLoading) return <Loader />;

  return (
    <Screen>
      <ScreenHeader title={editing ? t("market.editProduct") : t("market.addProduct")} />
      <ErrorText message={error} />

      <Text style={styles.label}>{t("market.photos")}</Text>
      <View style={styles.photos}>
        {images.map((url) => (
          <View key={url} style={styles.photoWrap}>
            <Image source={{ uri: thumb(url, 200) }} style={styles.photo} />
            <Pressable onPress={() => setImages((p) => p.filter((u) => u !== url))} style={styles.remove}
              accessibilityRole="button" accessibilityLabel="Remove photo" hitSlop={8}>
              <Text style={styles.removeText}>×</Text>
            </Pressable>
          </View>
        ))}
        {images.length < 5 && (
          <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel={t("market.addPhoto")} style={[styles.photo, styles.add]}>
            {uploading ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.addText}>＋{"\n"}{t("market.addPhoto")}</Text>}
          </Pressable>
        )}
      </View>
      {uploading && <Text style={styles.hint}>{t("market.uploading")}</Text>}

      <FormInput control={control} name="name" label={t("market.productName")} error={errors.name?.message} />

      <Text style={styles.label}>{t("market.category")}</Text>
      <Chips options={(cats.data ?? []).map((c) => ({ value: c.id, label: categoryName(lang, c) }))} value={categoryId} onChange={setCategoryId} />

      <FormInput control={control} name="price" label={t("market.pricePerUnit")} error={errors.price?.message} keyboardType="decimal-pad" />
      <Text style={styles.label}>{t("market.unit")}</Text>
      <Chips options={UNITS.map((u) => ({ value: u, label: unitLabel(t, u) }))} value={unit} onChange={setUnit} />
      <FormInput control={control} name="quantity" label={t("market.qtyAvailable")} error={errors.quantity?.message} keyboardType="decimal-pad" />
      <FormInput control={control} name="region" label={t("market.region")} />
      <FormInput control={control} name="description" label={t("market.description")} multiline numberOfLines={4}
        style={{ minHeight: 90, textAlignVertical: "top" }} />

      {editing && (
        <>
          <Text style={styles.label}>{t("market.status")}</Text>
          <Chips options={PRODUCT_STATUSES.map((s) => ({ value: s, label: t(`productStatus.${s}`) }))} value={pstatus} onChange={setPstatus} />
        </>
      )}

      <Button title={t("farm.save")} onPress={onSubmit} loading={isSubmitting} disabled={uploading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  hint: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  photoWrap: { position: "relative" },
  photo: { width: 88, height: 88, borderRadius: radius.md, backgroundColor: colors.border },
  add: { alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primary, backgroundColor: colors.white },
  addText: { color: colors.primary, textAlign: "center", fontWeight: "600", fontSize: 12 },
  remove: { position: "absolute", top: -6, right: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.error, alignItems: "center", justifyContent: "center" },
  removeText: { color: colors.white, fontSize: 16, fontWeight: "700", lineHeight: 18 },
});

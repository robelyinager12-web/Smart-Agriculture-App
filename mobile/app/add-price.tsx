import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Text } from "react-native";
import { z } from "zod";
import { FormInput } from "@/components/forms/FormInput";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { TFn, useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { createPrice } from "@/services/price";
import { str, today } from "@/utils/forms";

const toNum = (v: string) => Number(v.trim().replace(",", "."));

const makeSchema = (t: TFn) =>
  z.object({
    commodity: z.string().trim().min(2, t("validation.short")).max(100),
    market: z.string().trim().min(2, t("validation.short")).max(100),
    region: z.string().max(100),
    price: z.string().refine((v) => toNum(v) > 0, t("validation.price")),
    unit: z.string().trim().min(1, t("validation.short")).max(20),
    currency: z.string().trim().length(3, t("validation.currency")),
    date: z.string().trim().refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && v <= today(), t("validation.priceDate")),
    source: z.string().trim().min(2, t("validation.source")).max(150),
    sourceUrl: z.string().trim().refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), t("validation.url")),
  });
type Form = z.infer<ReturnType<typeof makeSchema>>;

export default function AddPriceScreen() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(makeSchema(t)),
    defaultValues: { commodity: "", market: "", region: "", price: "", unit: "quintal", currency: "ETB", date: today(), source: "", sourceUrl: "" },
  });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await createPrice({
        commodity: v.commodity.trim(), market: v.market.trim(), region: str(v.region), price: toNum(v.price),
        unit: v.unit.trim(), currency: v.currency.trim().toUpperCase(), priceDate: v.date.trim(),
        source: v.source.trim(), sourceUrl: str(v.sourceUrl),
      });
      qc.invalidateQueries({ queryKey: ["prices"] });
      router.back();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;
  if (user?.role !== "ADMIN") {
    return (
      <Screen>
        <ScreenHeader title={t("prices.add")} />
        <Text style={{ color: colors.muted, fontSize: 15 }}>{t("prices.onlyAdmin")}</Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title={t("prices.add")} />
      <ErrorText message={error} />
      <FormInput control={control} name="commodity" label={t("prices.commodity")} error={errors.commodity?.message} />
      <FormInput control={control} name="market" label={t("prices.market")} error={errors.market?.message} />
      <FormInput control={control} name="region" label={t("prices.region")} />
      <FormInput control={control} name="price" label={t("prices.price")} error={errors.price?.message} keyboardType="decimal-pad" />
      <FormInput control={control} name="unit" label={t("prices.unit")} error={errors.unit?.message} autoCapitalize="none" />
      <FormInput control={control} name="currency" label={t("prices.currency")} error={errors.currency?.message} autoCapitalize="characters" />
      <FormInput control={control} name="date" label={t("prices.date")} error={errors.date?.message} keyboardType="numbers-and-punctuation" autoCapitalize="none" />
      <FormInput control={control} name="source" label={t("prices.sourceName")} error={errors.source?.message} />
      <FormInput control={control} name="sourceUrl" label={t("prices.sourceUrl")} error={errors.sourceUrl?.message} autoCapitalize="none" keyboardType="url" />
      <Button title={t("farm.save")} onPress={onSubmit} loading={isSubmitting} />
    </Screen>
  );
}

import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams } from "expo-router";
import { Image, Linking, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchResource } from "@/services/resource";
import { thumb } from "@/utils/format";

export default function ResourceDetail() {
  const { t, lang } = useI18n();
  const { status } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ["resource", id], queryFn: () => fetchResource(id), enabled: !!id && status === "signedIn" });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const r = q.data;
  const am = lang === "am";
  const title = r ? (am && r.titleAm ? r.titleAm : r.titleEn) : t("learn.title");
  const content = r ? (am ? r.contentAm ?? r.contentEn : r.contentEn ?? r.contentAm) : null;
  const fallback = !!r && am && !r.contentAm && !!r.contentEn;

  return (
    <Screen>
      <ScreenHeader title={title} />
      {q.isLoading && <Loader />}
      {q.error && <ErrorText message={errorMessage(q.error, t)} />}
      {r && (
        <>
          <View style={styles.badge}><Text style={styles.badgeText}>{t(`resourceType.${r.type}`)}</Text></View>
          {!!r.imageUrl && <Image source={{ uri: thumb(r.imageUrl, 900) }} style={styles.img} accessibilityIgnoresInvertColors />}
          {fallback && <Text style={styles.note}>{t("learn.fallback")}</Text>}
          {!!content && <Text style={styles.body} selectable>{content}</Text>}
          {!!r.videoUrl && <Button title={t("learn.watch")} onPress={() => Linking.openURL(r.videoUrl as string)} />}
          {!!r.author && <Text style={styles.meta}>{t("learn.by")} {r.author.fullName}</Text>}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: "flex-start", backgroundColor: colors.secondary, borderRadius: 12, paddingVertical: 3, paddingHorizontal: 10, marginBottom: 12 },
  badgeText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  img: { width: "100%", height: 200, borderRadius: radius.lg, backgroundColor: colors.border, marginBottom: 12 },
  note: { fontSize: 13, color: colors.muted, marginBottom: 8 },
  body: { fontSize: 16, color: colors.text, lineHeight: 25, marginBottom: 16 },
  meta: { fontSize: 13, color: colors.muted, marginTop: 14 },
});

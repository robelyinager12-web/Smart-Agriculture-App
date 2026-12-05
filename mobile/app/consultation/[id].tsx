import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { PhotoStrip } from "@/components/ui/PhotoStrip";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { usePhotos } from "@/hooks/usePhotos";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { closeConsultation, fetchConsultation, sendMessage } from "@/services/consultation";
import { confirmAction } from "@/utils/confirm";
import { thumb } from "@/utils/format";

export default function ConsultationDetail() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const photos = usePhotos(3, setError);

  // Refreshes by itself so answers appear without leaving the screen.
  const q = useQuery({
    queryKey: ["consultation", id],
    queryFn: () => fetchConsultation(id),
    enabled: !!id && status === "signedIn",
    refetchInterval: 15000,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["consultation", id] });
    qc.invalidateQueries({ queryKey: ["consultations"] });
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  const send = useMutation({
    mutationFn: () => sendMessage(id, { body: text.trim(), imageUrls: photos.images }),
    onSuccess: () => {
      setText("");
      photos.reset();
      setError(null);
      refresh();
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  const close = useMutation({
    mutationFn: () => closeConsultation(id),
    onSuccess: () => {
      refresh();
      router.back();
    },
    onError: (e) => setError(errorMessage(e, t)),
  });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const c = q.data;
  const canReply = !!c && c.status !== "CLOSED" && (user?.role === "FARMER" || user?.role === "EXPERT");
  const isOwnerFarmer = !!c && user?.role === "FARMER" && c.farmer.id === user.id;

  const submit = () => {
    if (!text.trim()) return setError(t("validation.messageRequired"));
    if (photos.uploading) return;
    setError(null);
    send.mutate();
  };

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <ScreenHeader title={c?.subject ?? t("consult.title")} />
      {q.isLoading && <Loader />}
      {q.error && <ErrorText message={errorMessage(q.error, t)} />}

      {c && (
        <>
          <Text style={styles.meta}>
            {t("consult.farmer")}: {c.farmer.fullName}
            {c.expert ? ` · ${t("consult.answeredBy")}: ${c.expert.fullName}` : ` · ${t("consult.waiting")}`}
            {c.crop ? ` · ${c.crop.name}` : ""}
          </Text>

          {c.messages?.map((m) => {
            const mine = m.sender.id === user?.id;
            return (
              <View key={m.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={[styles.sender, mine && { color: colors.secondary }]}>{mine ? t("consult.you") : m.sender.fullName}</Text>
                <Text style={[styles.body, mine && { color: colors.white }]} selectable>{m.body}</Text>
                {m.imageUrls.map((u) => (
                  <Image key={u} source={{ uri: thumb(u, 600) }} style={styles.img} accessibilityIgnoresInvertColors />
                ))}
                <Text style={[styles.time, mine && { color: colors.secondary }]}>{new Date(m.createdAt).toLocaleString()}</Text>
              </View>
            );
          })}

          {c.status === "CLOSED" && <Text style={styles.closed}>{t("consult.closed")}</Text>}
          <ErrorText message={error} />

          {canReply && (
            <View style={{ marginTop: 8 }}>
              <Input label={t("consult.reply")} value={text} onChangeText={setText} multiline numberOfLines={4}
                style={{ minHeight: 80, textAlignVertical: "top" }} />
              <PhotoStrip images={photos.images} uploading={photos.uploading} canAdd={photos.canAdd} onAdd={photos.pick} onRemove={photos.remove} />
              <Button title={t("consult.sendReply")} onPress={submit} loading={send.isPending} disabled={photos.uploading} />
            </View>
          )}

          {isOwnerFarmer && c.status !== "CLOSED" && (
            <View style={{ marginTop: 14 }}>
              <Button title={t("consult.close")} variant="outline" loading={close.isPending}
                onPress={() => confirmAction(t("consult.closeConfirm"), t("consult.closeBody"), t("common.yes"), t("common.cancel"), () => close.mutate(), false)} />
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { fontSize: 13, color: colors.muted, marginBottom: 12 },
  bubble: { maxWidth: "90%", borderRadius: radius.lg, padding: 12, marginBottom: 10 },
  mine: { alignSelf: "flex-end", backgroundColor: colors.primary },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.surface },
  sender: { fontSize: 12, fontWeight: "700", color: colors.primary, marginBottom: 4 },
  body: { fontSize: 15, color: colors.text, lineHeight: 22 },
  img: { width: 200, height: 150, borderRadius: radius.md, marginTop: 8, backgroundColor: colors.border },
  time: { fontSize: 11, color: colors.muted, marginTop: 6 },
  closed: { fontSize: 14, color: colors.muted, textAlign: "center", marginVertical: 12 },
});

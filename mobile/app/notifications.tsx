import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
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
import { fetchNotifications, markAllRead, markRead } from "@/services/notification";

export default function NotificationsScreen() {
  const { t } = useI18n();
  const { status } = useAuth();
  const qc = useQueryClient();

  const list = useQuery({
    queryKey: ["notifications", "all"],
    queryFn: () => fetchNotifications(50),
    enabled: status === "signedIn",
  });

  const refreshAll = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  const readOne = useMutation({ mutationFn: markRead, onSuccess: refreshAll });
  const readAll = useMutation({ mutationFn: markAllRead, onSuccess: refreshAll });

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const data = list.data;

  return (
    <Screen onRefresh={() => list.refetch()} refreshing={list.isRefetching}>
      <ScreenHeader title={t("notifications.title")} />
      {list.isLoading && <Loader />}
      {list.error && (
        <>
          <ErrorText message={errorMessage(list.error, t)} />
          <Button title={t("common.retry")} onPress={() => list.refetch()} />
        </>
      )}

      {data && data.unreadCount > 0 && (
        <Button title={t("notifications.markAll")} variant="outline" loading={readAll.isPending} onPress={() => readAll.mutate()} />
      )}
      {data && data.items.length === 0 && <Text style={styles.empty}>{t("notifications.empty")}</Text>}

      <View style={{ marginTop: 12 }}>
        {data?.items.map((n) => (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            onPress={() => !n.isRead && readOne.mutate(n.id)}
            style={[styles.card, !n.isRead && styles.unread]}
          >
            <Text style={styles.title}>{n.title}</Text>
            <Text style={styles.body}>{n.body}</Text>
            <Text style={styles.time}>{new Date(n.createdAt).toLocaleString()}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.muted, fontSize: 15, marginTop: 16 },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 14, marginBottom: 10 },
  unread: { borderLeftWidth: 4, borderLeftColor: colors.accent },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.text, marginTop: 4 },
  time: { fontSize: 12, color: colors.muted, marginTop: 6 },
});

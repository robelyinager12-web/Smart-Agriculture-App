import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { StatCard } from "@/components/cards/StatCard";
import { WeatherCard } from "@/components/cards/WeatherCard";
import { Screen } from "@/components/ui/Screen";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useWeather, useWeatherLocation } from "@/hooks/useWeather";
import { useI18n } from "@/i18n";
import { errorMessage } from "@/services/api";
import { fetchNotifications } from "@/services/notification";
import { fetchStats } from "@/services/stats";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export default function Home() {
  const { t } = useI18n();
  const { user, status } = useAuth();
  const router = useRouter();
  const signedIn = status === "signedIn";

  const loc = useWeatherLocation();
  const { current } = useWeather(loc.coords);
  const stats = useQuery({
    queryKey: ["stats", user?.role],
    queryFn: () => fetchStats(user!.role),
    enabled: signedIn && !!user,
  });
  const notes = useQuery({
    queryKey: ["notifications", "recent"],
    queryFn: () => fetchNotifications(3),
    enabled: signedIn,
  });

  const refreshing = current.isRefetching || stats.isRefetching || notes.isRefetching;
  const refresh = () => {
    current.refetch();
    stats.refetch();
    notes.refetch();
  };

  const tiles: { label: string; icon: IconName; path: string; show: boolean }[] = [
    { label: t("quick.weather"), icon: "partly-sunny", path: "/weather", show: true },
    { label: t("quick.farm"), icon: "leaf", path: "/(tabs)/my-farm", show: user?.role === "FARMER" },
    { label: t("quick.market"), icon: "storefront", path: "/(tabs)/marketplace", show: true },
    { label: t("quick.assistant"), icon: "chatbubbles", path: "/(tabs)/ai-assistant", show: true },
    { label: t("quick.alerts"), icon: "notifications", path: "/notifications", show: true },
    { label: t("quick.consult"), icon: "people", path: "/consultations", show: user?.role === "FARMER" || user?.role === "EXPERT" },
    { label: t("quick.learn"), icon: "book", path: "/resources", show: true },
    { label: t("quick.prices"), icon: "trending-up", path: "/market-prices", show: true },
  ];

  const unread = notes.data?.unreadCount ?? 0;

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Text style={styles.hello}>
        {t("home.welcome")}{user ? `, ${user.fullName}` : ""} 👋
      </Text>

      <WeatherCard
        data={current.data}
        loading={loc.loading || current.isLoading}
        error={current.error ? errorMessage(current.error, t) : null}
        onPress={() => router.push(href("/weather"))}
      />

      {!!stats.data?.length && (
        <View style={styles.statsRow}>
          {stats.data.map((s) => (
            <StatCard key={s.label} label={t(s.label)} value={s.value} icon={s.icon} />
          ))}
        </View>
      )}

      <Text style={styles.section}>{t("home.quick")}</Text>
      <View style={styles.grid}>
        {tiles.filter((x) => x.show).map((x) => (
          <Pressable key={x.path} accessibilityRole="button" accessibilityLabel={x.label}
            onPress={() => router.push(href(x.path))} style={styles.tile}>
            <Ionicons name={x.icon} size={28} color={colors.primary} />
            <Text style={styles.tileText} numberOfLines={2}>{x.label}</Text>
            {x.path === "/notifications" && unread > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text></View>
            )}
          </Pressable>
        ))}
      </View>

      <View style={styles.sectionRow}>
        <Text style={styles.section}>{t("home.recent")}</Text>
        <Pressable onPress={() => router.push(href("/notifications"))} hitSlop={8}>
          <Text style={styles.link}>{t("home.seeAll")}</Text>
        </Pressable>
      </View>
      {notes.data && notes.data.items.length === 0 && <Text style={styles.empty}>{t("home.noNotifications")}</Text>}
      {notes.data?.items.map((n) => (
        <View key={n.id} style={[styles.note, !n.isRead && styles.noteUnread]}>
          <Text style={styles.noteTitle}>{n.title}</Text>
          <Text style={styles.noteBody} numberOfLines={2}>{n.body}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hello: { fontSize: 22, fontWeight: "700", color: colors.primary, marginBottom: 14 },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  section: { fontSize: 17, fontWeight: "700", color: colors.text, marginTop: 22, marginBottom: 10 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  link: { color: colors.primary, fontWeight: "600", marginBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: "31%", flexGrow: 1, minHeight: 92, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 12, justifyContent: "space-between" },
  tileText: { fontSize: 13, fontWeight: "600", color: colors.text },
  badge: { position: "absolute", top: 8, right: 8, backgroundColor: colors.accent, borderRadius: 10, minWidth: 20, height: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: "700" },
  empty: { color: colors.muted, fontSize: 14 },
  note: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginBottom: 8 },
  noteUnread: { borderLeftWidth: 4, borderLeftColor: colors.accent },
  noteTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  noteBody: { fontSize: 13, color: colors.muted, marginTop: 2 },
});

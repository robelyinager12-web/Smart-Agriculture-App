import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { weatherIcon } from "@/components/weather/icon";
import { colors, radius } from "@/constants/colors";
import { useI18n } from "@/i18n";
import { tipText, wxLabel } from "@/i18n/helpers";
import type { CurrentWeather } from "@/types";

interface Props {
  data?: CurrentWeather;
  loading: boolean;
  error: string | null;
  onPress: () => void;
}

export function WeatherCard({ data, loading, error, onPress }: Props) {
  const { t, lang } = useI18n();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t("weather.title")} style={styles.card}>
      {loading && <ActivityIndicator color={colors.white} />}
      {!loading && error && <Text style={styles.error}>{error}</Text>}
      {!loading && !error && data && (
        <>
          <View style={styles.top}>
            <View style={{ flex: 1 }}>
              <Text style={styles.place} numberOfLines={1}>{data.location.name ?? t("weather.title")}</Text>
              <Text style={styles.temp}>{Math.round(data.temperature)}°C</Text>
              <Text style={styles.desc}>{wxLabel(t, data.condition, data.description)}</Text>
            </View>
            <Ionicons name={weatherIcon(data.icon)} size={64} color={colors.white} />
          </View>
          <View style={styles.row}>
            <Text style={styles.meta}>💧 {data.humidity}%</Text>
            <Text style={styles.meta}>🌧 {data.rainProbability}%</Text>
            <Text style={styles.meta}>💨 {data.windSpeed} m/s</Text>
          </View>
          {data.recommendations[0] && <Text style={styles.tip}>{tipText(lang, data.recommendations[0])}</Text>}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, minHeight: 120, justifyContent: "center" },
  top: { flexDirection: "row", alignItems: "center" },
  place: { color: colors.secondary, fontSize: 15, fontWeight: "600" },
  temp: { color: colors.white, fontSize: 44, fontWeight: "700" },
  desc: { color: colors.white, fontSize: 15 },
  row: { flexDirection: "row", gap: 16, marginTop: 8 },
  meta: { color: colors.white, fontSize: 14 },
  tip: { color: colors.white, fontSize: 14, marginTop: 12, backgroundColor: "rgba(255,255,255,0.15)", padding: 10, borderRadius: radius.md },
  error: { color: colors.white, fontSize: 14 },
});

import { Ionicons } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { ErrorText } from "@/components/ui/ErrorText";
import { Loader } from "@/components/ui/Loader";
import { Screen } from "@/components/ui/Screen";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { weatherIcon } from "@/components/weather/icon";
import { colors, radius } from "@/constants/colors";
import { href } from "@/constants/routes";
import { useAuth } from "@/hooks/useAuth";
import { useWeather, useWeatherLocation } from "@/hooks/useWeather";
import { useI18n } from "@/i18n";
import { dayName, tipText, wxLabel } from "@/i18n/helpers";
import { errorMessage } from "@/services/api";

export default function WeatherScreen() {
  const { t, lang } = useI18n();
  const { status } = useAuth();
  const loc = useWeatherLocation();
  const { current, forecast } = useWeather(loc.coords);

  if (status === "loading") return <Loader />;
  if (status === "signedOut") return <Redirect href={href("/(auth)/login")} />;

  const refresh = () => {
    current.refetch();
    forecast.refetch();
  };
  const refreshing = current.isRefetching || forecast.isRefetching;
  const err = current.error ?? forecast.error;
  const c = current.data;

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <ScreenHeader title={t("weather.title")} />
      <Text style={styles.source}>{t(`weather.source.${loc.source}`)}</Text>

      {(loc.loading || current.isLoading) && !err && <Loader />}

      {err && (
        <>
          <ErrorText message={errorMessage(err, t)} />
          <Button title={t("common.retry")} onPress={refresh} />
        </>
      )}

      {c && (
        <View style={styles.hero}>
          <Text style={styles.place}>{c.location.name ?? ""}</Text>
          <View style={styles.heroRow}>
            <Text style={styles.temp}>{Math.round(c.temperature)}°C</Text>
            <Ionicons name={weatherIcon(c.icon)} size={72} color={colors.white} />
          </View>
          <Text style={styles.desc}>{wxLabel(t, c.condition, c.description)}</Text>
          <View style={styles.metrics}>
            <Metric label={t("weather.feelsLike")} value={`${Math.round(c.feelsLike)}°`} />
            <Metric label={t("weather.humidity")} value={`${c.humidity}%`} />
            <Metric label={t("weather.rain")} value={`${c.rainProbability}%`} />
            <Metric label={t("weather.wind")} value={`${c.windSpeed} m/s`} />
          </View>
        </View>
      )}

      {c && (
        <>
          <Text style={styles.section}>{t("weather.advice")}</Text>
          {c.recommendations.map((tip) => (
            <View key={tip.code} style={styles.tip}>
              <Ionicons name="bulb" size={20} color={colors.accent} />
              <Text style={styles.tipText}>{tipText(lang, tip)}</Text>
            </View>
          ))}
        </>
      )}

      {forecast.data && (
        <>
          <Text style={styles.section}>{t("weather.forecast")}</Text>
          {forecast.data.days.map((d) => (
            <View key={d.date} style={styles.day}>
              <Text style={styles.dayName}>{dayName(t, d.date)}</Text>
              <Ionicons name={weatherIcon(d.icon)} size={26} color={colors.primary} />
              <Text style={styles.rain}>🌧 {d.rainProbability}%</Text>
              <Text style={styles.range}>{Math.round(d.tempMin)}° / {Math.round(d.tempMax)}°</Text>
            </View>
          ))}
        </>
      )}

      {c && (
        <Text style={styles.footer}>
          {t("weather.provider")} · {t("weather.updated")} {new Date(c.fetchedAt).toLocaleTimeString()}
        </Text>
      )}
    </Screen>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel} numberOfLines={2}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  source: { fontSize: 13, color: colors.muted, marginBottom: 12 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 20 },
  place: { color: colors.secondary, fontSize: 16, fontWeight: "600" },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  temp: { color: colors.white, fontSize: 56, fontWeight: "700" },
  desc: { color: colors.white, fontSize: 17, marginTop: 2 },
  metrics: { flexDirection: "row", gap: 8, marginTop: 18 },
  metricValue: { color: colors.white, fontSize: 18, fontWeight: "700" },
  metricLabel: { color: colors.secondary, fontSize: 12 },
  section: { fontSize: 18, fontWeight: "700", color: colors.text, marginTop: 22, marginBottom: 10 },
  tip: { flexDirection: "row", gap: 10, backgroundColor: colors.surface, borderRadius: radius.md, padding: 12, marginBottom: 8, alignItems: "center" },
  tipText: { flex: 1, fontSize: 14, color: colors.text },
  day: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 },
  dayName: { width: 56, fontSize: 15, fontWeight: "700", color: colors.text },
  rain: { fontSize: 14, color: colors.muted },
  range: { fontSize: 15, fontWeight: "600", color: colors.text, minWidth: 74, textAlign: "right" },
  footer: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: 20 },
});

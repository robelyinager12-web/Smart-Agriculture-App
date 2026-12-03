import { z } from "zod";
import { env } from "../config/env";
import { ApiError } from "../utils/apiError";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

const cache = new Map<string, { at: number; data: any }>();
const TTL = 10 * 60 * 1000;

async function owm(path: "weather" | "forecast", lat: number, lon: number) {
  if (!env.OPENWEATHER_API_KEY) throw new ApiError(503, "Weather service is not configured");
  const key = `${path}:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;

  const url = `https://api.openweathermap.org/data/2.5/${path}?lat=${lat}&lon=${lon}&units=metric&appid=${env.OPENWEATHER_API_KEY}`;
  let res: Response;
  try { res = await fetch(url, { signal: AbortSignal.timeout(8000) }); }
  catch { throw new ApiError(502, "Weather provider unreachable"); }
  if (!res.ok) throw new ApiError(502, "Weather provider error");
  const data = await res.json();
  cache.set(key, { at: Date.now(), data });
  return data;
}

type Tip = { code: string; en: string; am: string };

function recommend(temp: number, humidity: number, rainProb: number, wind: number): Tip[] {
  const tips: Tip[] = [];
  if (rainProb >= 70) tips.push({ code: "HEAVY_RAIN", en: "Heavy rain likely. Avoid spraying and fertilizer application today.", am: "ከባድ ዝናብ ይጠበቃል። ዛሬ ማዳበሪያ እና ፀረ-ተባይ መርጨት ያስወግዱ።" });
  else if (rainProb >= 40) tips.push({ code: "RAIN_POSSIBLE", en: "Rain is possible. You may delay irrigation.", am: "ዝናብ ሊኖር ይችላል። ማጠጣቱን ማዘግየት ይችላሉ።" });
  if (temp >= 32) tips.push({ code: "HOT", en: "Very hot. Irrigate early morning or evening.", am: "ሙቀቱ ከፍተኛ ነው። ሰብሎችን በማለዳ ወይም ማታ ያጠጡ።" });
  if (temp <= 5) tips.push({ code: "COLD", en: "Cold risk. Cover young seedlings.", am: "ቅዝቃዜ ሊኖር ይችላል። ለስላሳ ችግኞችን ይሸፍኑ።" });
  if (humidity >= 85) tips.push({ code: "HUMID", en: "High humidity. Watch for fungal disease signs.", am: "እርጥበት ከፍተኛ ነው። የፈንገስ በሽታ ምልክቶችን ይከታተሉ።" });
  if (wind >= 8) tips.push({ code: "WINDY", en: "Strong wind. Avoid spraying pesticides.", am: "ኃይለኛ ንፋስ አለ። ፀረ-ተባይ መርጨት ያስወግዱ።" });
  if (!tips.length) tips.push({ code: "GOOD", en: "Conditions are suitable for normal farm work.", am: "ሁኔታው ለእርሻ ሥራ ተስማሚ ነው።" });
  return tips;
}

export async function current(query: unknown) {
  const { lat, lon } = querySchema.parse(query);
  const [now, fc] = await Promise.all([owm("weather", lat, lon), owm("forecast", lat, lon)]);
  const rainProbability = Math.round((fc.list?.[0]?.pop ?? 0) * 100);
  return {
    location: { name: now.name, country: now.sys?.country, lat, lon },
    temperature: now.main.temp,
    feelsLike: now.main.feels_like,
    humidity: now.main.humidity,
    windSpeed: now.wind?.speed ?? 0,
    condition: now.weather?.[0]?.main,
    description: now.weather?.[0]?.description,
    icon: now.weather?.[0]?.icon,
    rainProbability,
    recommendations: recommend(now.main.temp, now.main.humidity, rainProbability, now.wind?.speed ?? 0),
    source: "OpenWeather",
    fetchedAt: new Date().toISOString(),
  };
}

export async function forecast(query: unknown) {
  const { lat, lon } = querySchema.parse(query);
  const fc = await owm("forecast", lat, lon);
  const tz: number = fc.city?.timezone ?? 0;

  const days = new Map<string, any[]>();
  for (const it of fc.list as any[]) {
    const day = new Date((it.dt + tz) * 1000).toISOString().slice(0, 10);
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(it);
  }

  const out = [...days.entries()].slice(0, 5).map(([date, items]) => {
    const temps = items.map((i) => i.main.temp);
    const rep = items[Math.floor(items.length / 2)];
    const rainProbability = Math.round(Math.max(...items.map((i) => i.pop ?? 0)) * 100);
    const humidity = Math.round(items.reduce((s, i) => s + i.main.humidity, 0) / items.length);
    const maxWind = Math.max(...items.map((i) => i.wind?.speed ?? 0));
    return {
      date,
      tempMin: Math.min(...temps),
      tempMax: Math.max(...temps),
      humidity,
      rainProbability,
      rainMm: items.reduce((s, i) => s + (i.rain?.["3h"] ?? 0), 0),
      condition: rep.weather?.[0]?.main,
      description: rep.weather?.[0]?.description,
      icon: rep.weather?.[0]?.icon,
      recommendations: recommend(Math.max(...temps), humidity, rainProbability, maxWind),
    };
  });

  return { location: { name: fc.city?.name, lat, lon }, days: out, source: "OpenWeather", fetchedAt: new Date().toISOString() };
}

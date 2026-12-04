import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import { useAuth } from "@/hooks/useAuth";
import { fetchFarms } from "@/services/farm";
import { fetchCurrent, fetchForecast } from "@/services/weather";

export interface Coords { lat: number; lon: number }
export type LocationSource = "farm" | "gps" | "default";

const DEFAULT: Coords = { lat: 9.03, lon: 38.74 }; // Addis Ababa, clearly labeled in the UI

async function getGps(): Promise<Coords | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== "granted") return null;
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    const pos = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } catch {
    return null;
  }
}

export function useWeatherLocation() {
  const { user, status } = useAuth();
  const isFarmer = user?.role === "FARMER";

  const farms = useQuery({
    queryKey: ["farms", "coords"],
    queryFn: fetchFarms,
    enabled: status === "signedIn" && isFarmer,
    retry: false,
  });
  const farm = farms.data?.items.find((f) => f.latitude != null && f.longitude != null);
  const farmsDone = status === "signedIn" && (!isFarmer || farms.isFetched);

  const gps = useQuery({
    queryKey: ["gps"],
    queryFn: getGps,
    enabled: farmsDone && !farm,
    staleTime: 10 * 60_000,
    retry: false,
  });

  let coords: Coords | null = null;
  let source: LocationSource = "default";
  if (farm) {
    coords = { lat: farm.latitude as number, lon: farm.longitude as number };
    source = "farm";
  } else if (farmsDone && gps.isFetched) {
    if (gps.data) {
      coords = gps.data;
      source = "gps";
    } else {
      coords = DEFAULT;
    }
  }
  return { coords, source, loading: coords === null };
}

export function useWeather(coords: Coords | null) {
  const key = coords ? [coords.lat.toFixed(2), coords.lon.toFixed(2)] : null;
  const current = useQuery({
    queryKey: ["weather", "current", key],
    queryFn: () => fetchCurrent(coords!.lat, coords!.lon),
    enabled: !!coords,
    staleTime: 10 * 60_000,
  });
  const forecast = useQuery({
    queryKey: ["weather", "forecast", key],
    queryFn: () => fetchForecast(coords!.lat, coords!.lon),
    enabled: !!coords,
    staleTime: 10 * 60_000,
  });
  return { current, forecast };
}

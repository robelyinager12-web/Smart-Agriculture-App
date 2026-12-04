import { api } from "./api";
import type { CurrentWeather, Forecast } from "@/types";

export const fetchCurrent = (lat: number, lon: number) =>
  api.get("/weather/current", { params: { lat, lon } }).then((r) => r.data as CurrentWeather);

export const fetchForecast = (lat: number, lon: number) =>
  api.get("/weather/forecast", { params: { lat, lon } }).then((r) => r.data as Forecast);

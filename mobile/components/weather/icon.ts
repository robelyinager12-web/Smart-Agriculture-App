import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

type IconName = ComponentProps<typeof Ionicons>["name"];

export function weatherIcon(code?: string): IconName {
  const night = !!code?.endsWith("n");
  switch (code?.slice(0, 2)) {
    case "01": return night ? "moon" : "sunny";
    case "02": return night ? "cloudy-night" : "partly-sunny";
    case "03":
    case "04": return "cloudy";
    case "09":
    case "10": return "rainy";
    case "11": return "thunderstorm";
    case "13": return "snow";
    case "50": return "water";
    default: return "partly-sunny";
  }
}
